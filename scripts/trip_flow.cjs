/* Drive the actual app against an isolated fake GPS, audio player, map and weather.
   No real browser permissions or third-party network requests. */
const fs=require('node:fs'),vm=require('node:vm'),A=require('node:assert/strict'),path=require('node:path');
const base=path.resolve(__dirname,'../src');
const el={};
function node(){return {value:'',style:{},dataset:{},classList:{add(){},toggle(){},remove(){}},setAttribute(){},append(){},replaceChildren(){},focus(){},parentElement:{classList:{toggle(){}}}}}
for(const m of fs.readFileSync(base+'/trip.html','utf8').matchAll(/id="([^"]+)"/g))el[m[1]]=node();
el.lang.value='hi';el.voice.checked=true;
let ticker,t=1800000000000,now=()=>t,watch,deny,geoStarted=0,clears=0,requests=[],spoken=[],events={},mode=45;
const player=class{pause(){}async play(){spoken.push(this.src);this.onplaying()}};
const map={setView(){return this},addTo(){return this},addAttribution(){return this},on(){return this},fitBounds(){},getCenter(){return [18,73]},getZoom(){return 11},invalidateSize(){},clearLayers(){},removeLayer(){},setLatLng(){return this},setRadius(){return this}};
const L={map:()=>map,control:{zoom:()=>map,attribution:()=>map},latLngBounds:()=>({contains:()=>true}),layerGroup:()=>map,polyline:()=>map,marker:()=>map,divIcon:()=>map,circle:()=>map,circleMarker:()=>map};
const state={
 FrostTrip:require(base+'/assets/engine.js'),L,corridorLayer:()=>map,Audio:player,URLSearchParams,AbortController,console,
 Date:class extends Date{static now(){return now()}},performance:{now},setTimeout,clearTimeout,setInterval:f=>{ticker=f},
 document:{getElementById:id=>el[id],body:node(),createElement:node,hidden:false,addEventListener:(k,f)=>events[k]=f},
 window:{addEventListener:(k,f)=>events[k]=f,scrollTo(){}},isSecureContext:true,ResizeObserver:class{observe(){}},
 navigator:{onLine:true,geolocation:{watchPosition:(ok,bad)=>{watch=ok;deny=bad;return ++geoStarted},clearWatch:()=>clears++}},
 fetch:async url=>{
  if(url.startsWith('/assets/'))return {ok:true,json:async()=>require(base+url)};
  requests.push(url);const u=new URL(url);
  A.equal(u.hostname,'api.open-meteo.com');
  A.equal(u.searchParams.get('latitude'),'18.52');A.equal(u.searchParams.get('longitude'),'73.86');
  return {ok:true,json:async()=>({latitude:18.52,longitude:73.86,current_units:{visibility:'m',time:'unixtime'},current:{time:now()/1000,visibility:500,weather_code:mode}})};
 }
};
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 await vm.runInNewContext(fs.readFileSync(base+'/assets/trip.js','utf8'),state);
 A.equal(requests.length,0);A.equal(geoStarted,0);
 el.weather.checked=true;el.weather.onchange();await flush();A.equal(requests.length,1);A.equal(spoken.length,0);
 el.start.onclick();A.equal(geoStarted,1);
 const fix=()=>({timestamp:now(),coords:{latitude:18.521234,longitude:73.85667,accuracy:10,speed:8}});
 watch(fix());await flush();A.equal(el.wxLabel.textContent,'Fog in the forecast');
 A.equal(spoken.at(-1),'/assets/voice/hi-fog.mp3');
 watch(fix());await flush();A.equal(requests.length,2);
 for(let i=0;i<6;i++){t+=10000;watch(fix());ticker();await flush()}
 A.equal(spoken.filter(s=>s.includes('fog')).length,1);
 t+=50000;ticker();A.equal(el.state.textContent,'GPS unavailable');A.equal(spoken.at(-1),'/assets/voice/hi-gps.mp3');
 state.document.hidden=true;events.visibilitychange();const n=requests.length;watch(fix());await flush();A.equal(n,requests.length);A.equal(clears,1);
 state.document.hidden=false;events.visibilitychange();A.equal(geoStarted,2);watch(fix());await flush();
 el.end.onclick();A.equal(clears,2);A.equal(el.state.textContent,'Location off');
 const before=requests.length;watch(fix());await flush();A.equal(before,requests.length);
 el.weather.checked=false;el.weather.onchange();el.start.onclick();watch(fix());await flush();A.equal(before,requests.length);
 deny({code:1});A.match(el.gpsDetail.textContent,/denied/);
 for(const lang of ['en','mr','hi']){el.lang.value=lang;el.testVoice.onclick();await flush();A.equal(spoken.at(-1),'/assets/voice/'+lang+'-test.mp3')}
 console.log('PASS: explicit opt-ins, GPS rounding, automatic fog audio, repeated fixes, signal expiry, hidden pause/resume, stop, GPS-only mode, denial, three language clips (mock sensors).');
})().catch(e=>{console.error(e);process.exitCode=1});
