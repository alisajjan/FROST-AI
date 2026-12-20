/* Offline parity and service-worker dispatch checks: actual core + mock worker APIs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),core=require('../src/offline-core.js'),data=require('../src/offline-data.json');
const expected=JSON.parse(execFileSync(process.env.PYTHON||'python',['-c',"import json,sys;sys.path.insert(0,'src');from risk import evaluate;from demo import demo;from copilot import explain;print(json.dumps({'physics':[evaluate(v,s) for v in [1,90,1000] for s in [0,40,55,120,200]],'demo':demo(),'copilot':[explain(90,55,l) for l in ['en','hi','mr']]}))"],{cwd:root,encoding:'utf8'}));
let n=0;
for(const v of [1,90,1000])for(const s of [0,40,55,120,200])assert.deepEqual(core.evaluate(v,s),expected.physics[n++]);
assert.deepEqual(core.demo(data),expected.demo);
for(const [i,l] of ['en','hi','mr'].entries())assert.deepEqual(core.explain(90,55,l,data),expected.copilot[i]);
const handlers={},cached=new Set();let externalCalls=0;let claimed=false;
const mockSelf={location:{origin:'http://localhost'},FrostOffline:core,addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{claimed=true}}};
const caches={open:async()=>({addAll:async a=>a.forEach(x=>cached.add(x))}),keys:async()=>['frost-shell-v1.2.0','unrelated-cache','frost-shell-v3.0.0-r1'],delete:async k=>{assert.equal(k,'frost-shell-v1.2.0')},match:async p=>p==='/offline-data.json'?new Response(JSON.stringify(data)):cached.has(new URL(p.url).pathname)?new Response('cached shell'):undefined};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/service-worker.js'),'utf8'),{self:mockSelf,caches,URL,Response,importScripts:x=>assert.equal(x,'/offline-core.js'),fetch:async req=>{assert.equal(new URL(req.url).origin,'http://localhost');throw Error('server disconnected')}});
async function dispatch(req){let promise;handlers.fetch({request:req,respondWith:v=>{promise=v}});return promise;}
(async()=>{
 let p;handlers.install({waitUntil:x=>p=x});await p;assert(cached.has('/offline-core.js')&&cached.has('/offline-data.json')&&cached.has('/camera.js'));
 handlers.activate({waitUntil:x=>p=x});await p;assert(claimed);
 const base='http://localhost';
 let r=await dispatch(new Request(base+'/'));assert.equal(await r.text(),'cached shell');
 r=await dispatch(new Request(base+'/api/evaluate',{method:'POST',body:JSON.stringify({visibility_m:90,speed_kmh:55})}));assert.deepEqual(await r.json(),core.evaluate(90,55));assert.equal(r.headers.get('X-Frost-Mode'),'offline-simulation');
 for(const route of ['/api/demo','/api/routes','/api/evidence','/api/copilot?visibility=90&speed=55&lang=hi','/api/local-agent?visibility=90&speed=55','/api/agent-status']){
  r=await dispatch(new Request(base+route));assert.equal(r.status,200);assert.equal(r.headers.get('X-Frost-Mode'),'offline-simulation');assert(await r.json());
 }
 for(const route of ['/api/forecast','/api/road-routes','/api/route-weather']){r=await dispatch(new Request(base+route));assert.equal(r.status,403);}
 r=await dispatch(new Request(base+'/api/strands-agent'));assert.equal(r.status,503);assert.match((await r.json()).error,/local Python server/);
 assert.equal(await dispatch(new Request('https://example.invalid/')),undefined);
 console.log('PASS: 15 physics cases + demo + 3 copilot outputs match Python; worker install/activate, shell, POST calculation, 6 GET endpoints, 3 denied providers, cross-origin no interception (mock worker, no real browser).');
})().catch(e=>{console.error(e);process.exitCode=1});
