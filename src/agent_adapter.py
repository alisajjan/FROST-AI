"""Optional Strands + local Ollama adapter. Never falls back to paid providers."""
import os
from importlib.util import find_spec
from urllib.request import build_opener, ProxyHandler
from network_policy import NoRedirect
import json
from risk import evaluate

OLLAMA_URL="http://127.0.0.1:11434"
def fog_scenario(visibility_m:float,speed_kmh:float)->dict:
    """Compute a hypothetical braking distance, NOT real driving advice."""
    return evaluate(visibility_m,speed_kmh)

def local_model_health(fetch=None):
    """Query only the loopback Ollama models endpoint; no remote services."""
    if fetch is None:
        if os.environ.get("FROST_ENABLE_STRANDS")!="1":
            return {"reachable":False,"models":[],"reason":"Explicit opt-in required"}
        def fetch():
            with build_opener(ProxyHandler({}), NoRedirect()).open(OLLAMA_URL+"/api/tags",timeout=2) as response:
                return json.load(response)
    try:
        payload=fetch()
        models=[m["name"] for m in payload.get("models",[]) if isinstance(m.get("name"),str)]
        return {"reachable":True,"models":models}
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as exc:
        return {"reachable":False,"models":[],"reason":type(exc).__name__}

def status():
    installed=find_spec("strands") is not None
    return {"framework":"Strands Agents open source","installed":installed,
            "enabled":os.environ.get("FROST_ENABLE_STRANDS")=="1",
            "provider":"Offline rule policy; optional Ollama loopback only","model_calls_performed":False,
            "note":"Policy via local SDK; Ollama inference is opt-in. No Bedrock or paid remote fallback."}

def build_agent(agent_class=None,tool_decorator=None,model_class=None,tool_fn=fog_scenario):
    if os.environ.get("FROST_ENABLE_STRANDS")!="1":
        raise RuntimeError("Explicit FROST_ENABLE_STRANDS=1 required")
    if agent_class is None or tool_decorator is None or model_class is None:
        from strands import Agent,tool
        from strands.models.ollama import OllamaModel
        agent_class=Agent;tool_decorator=tool;model_class=OllamaModel
    model=model_class(host=OLLAMA_URL,model_id=local_model_name())
    return agent_class(model=model,tools=[tool_decorator(tool_fn)],
       system_prompt=("Use fog_scenario for physics. Hypothetical visibility only. "
                      "Never claim measured fog, safe routes, or field-validated accuracy. "
                      "Reply in the requested language."))

def local_model_name():
    model=os.getenv("FROST_LOCAL_MODEL","llama3.2")
    if not model or any(x in model.lower() for x in ("cloud","http://","https://")) or any(c.isspace() for c in model):
        raise ValueError("Only a named local model without cloud or remote URL is allowed")
    return model

def verify_runtime(prompt="Use fog_scenario for 90 metres hypothetical visibility and 55 km/h; explain limitations in Hindi."):
    """Evidence of an actual tool call, only when opted in and local runtime exists."""
    if not isinstance(prompt,str) or not 1<=len(prompt)<=1000:raise ValueError("Prompt length must be 1..1000")
    if os.environ.get("FROST_ENABLE_STRANDS")!="1":raise RuntimeError("Explicit opt-in required")
    model=local_model_name()
    health=local_model_health()
    if not health["reachable"] or not any(m==model or m==model+":latest" for m in health["models"]):
        raise RuntimeError("Selected local model is not available; no cloud fallback")
    # This wrapper records the real tool invocation independent of model-generated text.
    calls=[]
    def fog_scenario(visibility_m:float,speed_kmh:float)->dict:
        """Compute a hypothetical stopping distance, never road safety advice."""
        result=evaluate(visibility_m,speed_kmh)
        calls.append({"visibility_m":visibility_m,"speed_kmh":speed_kmh,"result":result})
        return result
    result=str(build_agent(tool_fn=fog_scenario)(prompt))
    return {"runtime":"Strands + Ollama (loopback)","model":model,"model_calls_performed":True,
            "tool_calls":calls,"tool_verified":bool(calls),"response":result,
            "status":"tool_execution_observed" if calls else "model_responded_without_verified_tool",
            "note":"Not field accuracy or road-safety verification"}

def invoke_local_agent(prompt):
    if not isinstance(prompt,str) or not 1<=len(prompt)<=1000:
        raise ValueError("Prompt length must be 1..1000")
    return verify_runtime(prompt)["response"]
