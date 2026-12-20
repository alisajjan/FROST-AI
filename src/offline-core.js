/* Offline core; deterministic research simulation only. No network calls here. */
(function(root){
"use strict";
function evaluate(v,s){
 if(typeof v==="boolean"||typeof s==="boolean"||v===null||s===null||v===""||s==="")throw Error("Expected numeric visibility and speed");
 v=Number(v);s=Number(s);
 if(!Number.isFinite(v)||!Number.isFinite(s)||v<1||v>100000||s<0||s>200)throw Error("Inputs outside supported range");
 const ms=s/3.6, stop=ms*2+ms*ms/(2*.5*9.81), margin=v-stop;
 const round=x=>Math.round(x*10)/10;
 return {stopping_distance_m:round(stop),visibility_margin_m:round(margin),scenario_label:margin<0?"Critical":margin<stop*.5?"Caution":"Lower",disclaimer:"Illustrative physics scenario; not validated road-safety advice."};
}
function explain(v,s,lang,data){
 const m=data.messages[lang];if(!m)throw Error("Unsupported language");
 const scenario=evaluate(v,s);
 return {language:lang,text:[m.intro,scenario.scenario_label==="Lower"?m.low:m.high,m.end].join(" "),scenario,agent:"deterministic-local",safety:"not navigation advice"};
}
function routePayload(data){
 return {routes:data.routes.map(r=>({...r,duration_min:Math.round(r.distance_km/r.speed_kmh*600)/10,...Object.fromEntries(Object.entries(evaluate(r.visibility_m,r.speed_kmh)).filter(([k])=>k!=="disclaimer"))})),synthetic:true,route_source:"Fictional illustrative scenarios",note:"Not real GPS routes, forecasts, safe-route recommendations, or navigation advice."};
}
function demo(data){
 const scenario={visibility_m:90,speed_kmh:55};
 return {scenario,physics:evaluate(90,55),routes:routePayload(data),copilot:Object.fromEntries(["hi","en","mr"].map(l=>[l,explain(90,55,l,data).text])),evidence:data.evidence,mode:"offline, deterministic, fictional routes",disclaimer:"Research simulation, not measured fog, field validation or navigation advice."};
}
async function handle(request,data){
 const u=new URL(request.url),p=u.pathname,q=u.searchParams,v=q.get("visibility"),s=q.get("speed"),l=q.get("lang")||"hi";
 const result=(status,body)=>({status,body});
 try {
  if(["/api/forecast","/api/road-routes","/api/route-weather"].includes(p))return result(403,{error:"External APIs disabled while offline. No provider call was made."});
  if(request.method==="POST"&&p==="/api/evaluate"){const body=await request.json();return result(200,evaluate(body.visibility_m,body.speed_kmh));}
  if(request.method!=="GET")return result(405,{error:"Unsupported method"});
  if(p==="/api/routes")return result(200,routePayload(data));
  if(p==="/api/demo")return result(200,demo(data));
  if(p==="/api/evidence")return result(200,data.evidence);
  if(p==="/api/strands-agent")return result(503,{error:"Real Strands execution needs the local Python server; no simulated SDK proof."});
  if(p==="/api/agent-status")return result(200,{installed:null,enabled:false,note:"Offline browser: local Strands runtime cannot be checked.",model_calls_performed:false});
  if(p==="/api/copilot")return result(200,explain(v,s,l,data));
  if(p==="/api/local-agent")return result(200,{agent_type:"deterministic_local_workflow",steps:[{name:"validate_and_calculate",result:evaluate(v,s)},{name:"explain",result:explain(v,s,l,data).text},{name:"evidence_check",result:"Simulation only; no observed visibility"}],framework:"No LLM or AWS Strands runtime used",evidence_build:data.evidence.build,safe_navigation_recommendation:false});
  return result(503,{error:"This endpoint needs the local server."});
 }catch(e){return result(400,{error:String(e.message||e)});}
}
const api={evaluate,explain,handle,routePayload,demo};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FrostOffline=api;
})(typeof self!=="undefined"?self:globalThis);
