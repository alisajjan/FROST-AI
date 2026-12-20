"""Genuine Strands SDK agent loop with a deterministic, offline policy provider.
This is NOT a generative LLM, Ollama, or a mock SDK. Strands dispatches the
registered tools based on domain-policy events emitted by LocalFogPolicy.
"""
import json, os
from importlib.metadata import version
from risk import evaluate
from copilot import explain, MESSAGES

def run_strands_scenario(visibility, speed, language="en"):
    if isinstance(visibility,bool) or isinstance(speed,bool): raise ValueError("Expected numeric values")
    v,s=float(visibility),float(speed)
    if language not in MESSAGES: raise ValueError("Unsupported language")
    if not (1<=v<=100000 and 0<=s<=200): raise ValueError("Inputs outside supported range")
    # Explicit offline provider: never instantiate the default Bedrock model.
    os.environ["OTEL_SDK_DISABLED"]="true"
    from strands import Agent,tool
    from strands.models import Model
    trace=[]

    @tool
    def fog_physics(visibility_m:float,speed_kmh:float)->dict:
        """Compute physics for a synthetic visibility and speed scenario."""
        result=evaluate(visibility_m,speed_kmh)
        trace.append({"tool":"fog_physics","input":{"visibility_m":visibility_m,"speed_kmh":speed_kmh},"result":result})
        return result

    @tool
    def fog_explanation(visibility_m:float,speed_kmh:float,language:str)->dict:
        """Explain a hypothetical scenario in English, Hindi, or Marathi."""
        result=explain(visibility_m,speed_kmh,language)
        trace.append({"tool":"fog_explanation","input":{"visibility_m":visibility_m,"speed_kmh":speed_kmh,"language":language},"result":result})
        return result

    return _run_tools([fog_physics,fog_explanation],
        [("fog_physics",{"visibility_m":v,"speed_kmh":s}),("fog_explanation",{"visibility_m":v,"speed_kmh":s,"language":language})],
        trace,"Synthetic scenario")

def _run_tools(tools,plan,trace,purpose):
    """Use the SDK tool registry, then verify tool results in the SDK conversation."""
    from strands import Agent
    from strands.models import Model
    names=[item[0] for item in plan]
    class LocalFogPolicy(Model):
        """Rule-based policy provider, not a language model or network client."""
        def __init__(self):
            self.config={"model_id":"frost-rule-policy"}
        def update_config(self,**config):self.config.update(config)
        def get_config(self):return dict(self.config)
        async def structured_output(self,*args,**kwargs):
            raise NotImplementedError("Structured output is not supported")
            yield {}
        async def stream(self,messages,tool_specs=None,system_prompt=None,**kwargs):
            available={t["name"] for t in (tool_specs or [])}
            if not set(names).issubset(available):
                raise RuntimeError("Required tools are missing from Strands registry")
            completed=[]
            calls={}
            for m in messages:
                for c in m.get("content",[]):
                    if "toolUse" in c:
                        t=c["toolUse"];calls[t["toolUseId"]]=t["name"]
                    if "toolResult" in c:
                        t=c["toolResult"]
                        if t.get("status")!="success":raise RuntimeError("Strands tool returned an error")
                        completed.append(calls.get(t["toolUseId"]))
            yield {"messageStart":{"role":"assistant"}}
            if completed!=names[:len(completed)]:raise RuntimeError("Unexpected tool order")
            if len(completed)<len(plan):
                name,params=plan[len(completed)]
            else:
                yield {"contentBlockStart":{"contentBlockIndex":0,"start":{}}}
                yield {"contentBlockDelta":{"contentBlockIndex":0,"delta":{"text":"FROST policy completed. "+purpose+". No driving advice."}}}
                yield {"contentBlockStop":{"contentBlockIndex":0}}
                yield {"messageStop":{"stopReason":"end_turn"}}
                yield {"metadata":{"usage":{"inputTokens":0,"outputTokens":0,"totalTokens":0},"metrics":{"latencyMs":0}}}
                return
            yield {"contentBlockStart":{"contentBlockIndex":0,"start":{"toolUse":{"toolUseId":"frost-"+name,"name":name}}}}
            yield {"contentBlockDelta":{"contentBlockIndex":0,"delta":{"toolUse":{"input":json.dumps(params)}}}}
            yield {"contentBlockStop":{"contentBlockIndex":0}}
            yield {"messageStop":{"stopReason":"tool_use"}}
            yield {"metadata":{"usage":{"inputTokens":0,"outputTokens":0,"totalTokens":0},"metrics":{"latencyMs":0}}}

    agent=Agent(model=LocalFogPolicy(),tools=tools,callback_handler=None,
                system_prompt="FROST "+purpose+". No navigation or safety claims.")
    agent("Run "+purpose+" locally.")
    if [r["tool"] for r in trace]!=names:
        raise RuntimeError("Required Strands tool calls were not observed")
    # Independently check SDK conversation tool results, not just our logs.
    sdk_results=[c["toolResult"] for m in agent.messages for c in m["content"] if "toolResult" in c]
    if len(sdk_results)!=2 or any(x.get("status")!="success" for x in sdk_results):
        raise RuntimeError("SDK tool result evidence missing")
    return {"runtime":"AWS Strands Agents SDK","sdk_version":version("strands-agents"),
            "provider":"deterministic local policy (not an LLM)","sdk_tool_results":len(sdk_results),
            "tool_verified":True,"tool_calls":trace,"llm_inference_performed":False,
            "response":trace[1]["result"]["text"],"status":"sdk_tool_execution_verified",
            "note":"Local SDK workflow. No field validation or navigation advice."}
