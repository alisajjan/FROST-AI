// Execute the actual inline dashboard scripts with a mock DOM and real loopback HTTP.
// This does not replace a browser's rendering, permissions, or service-worker tests.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const python=process.env.PYTHON||'python';
const installed=process.env.FROST_EXPECT_SDK===undefined
 ? require('node:child_process').spawnSync(python,['-c','import strands']).status===0
 : process.env.FROST_EXPECT_SDK==='1';
const child=spawn(python,['-u','-c',"import sys;sys.path.insert(0,'src');from app import Handler,ThreadingHTTPServer;s=ThreadingHTTPServer(('127.0.0.1',0),Handler);print(s.server_port,flush=True);s.serve_forever()"],{cwd:root,env:{...process.env,FROST_ALLOW_EXTERNAL_APIS:'0',FROST_ENABLE_STRANDS:'0'},stdio:['ignore','pipe','inherit']});
(async()=>{
 const port=await new Promise((resolve,reject)=>{child.stdout.once('data',d=>resolve(Number(d.toString().trim())));child.once('error',reject);child.once('exit',code=>reject(Error('server exited '+code)))});
 const base='http://127.0.0.1:'+port;
 const html=await (await fetch(base+'/lab.html')).text();
 const elements=new Map();
 function el(){return {value:'',textContent:'',children:[],style:{},disabled:false,appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(){}}}
 for(const m of html.matchAll(/id="([^"]+)"/g))elements.set(m[1],el());
 for(const [key,val] of Object.entries({v:'90',s:'55',language:'en-IN',lat:'18.5',lon:'73.85',slat:'18.5',slon:'73.85',elat:'18.6',elon:'73.9'})) elements.get(key).value=val;
 const document={getElementById:id=>{assert(elements.has(id),'missing element '+id);return elements.get(id)},createElement:el};
 const ctx=vm.createContext({document,window:{},navigator:{},URLSearchParams,fetch:(url,opts)=>{assert(url.startsWith('/'));return fetch(base+url,opts)},Error,console});
 for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
   if(m[1].includes('src=')){assert.equal(m[2].trim(),'','inline code on external script');continue;}
   vm.runInContext(m[2],ctx);
 }
 const content=id=>{const e=elements.get(id);return e.textContent+' '+e.children.map(x=>x.textContent).join(' ')};
 async function click(id,out,match){assert.equal(typeof elements.get(id).onclick,'function',id+' handler missing');await elements.get(id).onclick();assert.match(content(out),match,id);console.log('PASS '+id)}
 await click('run','out',/Stopping distance/);
 await click('routes','routeResults',/Valley Road/);
 await click('judgeDemo','judgeDemoResult',/Fictional routes: 3/);
 await click('localAgentButton','localAgentOutput',/evidence_check/);
 for (const lang of ['en-IN','hi-IN','mr-IN']){elements.get('language').value=lang;await click('copilotButton','copilotResult',/.{15}/u)}
 await click('evidenceButton','evidenceResults',/Stopping distance and route lab.*Road-level fog validation — pending/s);
 await click('agentStatus','agentResult',/Strands installed/);
 await click('weather','forecast',/disabled/);
 await click('realRoutes','realRouteResults',/disabled/);
 await click('routeWeather','realRouteResults',/disabled/);
 await click('strandsRun','strandsOutput',installed?/Verified AWS Strands SDK 1.70.0 · 2 successful tool results/:/Strands unavailable/);
 console.log('13 UI interaction checks passed (mock DOM, real local HTTP).');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>child.kill());
