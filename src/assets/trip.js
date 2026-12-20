(async()=>{
'use strict';
const $=id=>document.getElementById(id),E=FrostTrip;
const text=(id,value)=>$(id).textContent=value;
const show=(id,yes)=>$(id).hidden=!yes;
const time=t=>new Date(t*1000).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false});
const metres=v=>v>=1000?(v/1000).toFixed(1)+' km':Math.round(v)+' m';
const sec=()=>Math.floor(Date.now()/1000);
const getLocal=async name=>{const r=await fetch('/assets/'+name+'.json');if(!r.ok)throw Error('Asset unavailable');return r.json()};
let region,saved,phrases;
try{[region,saved,phrases]=await Promise.all(['region','corridor','phrases'].map(getLocal))}
catch{ text('ann','Local files did not load. Reconnect and reload while parked.');$('start').disabled=true;return }
const places=new Map([['pune',[18.5204,73.8567]],['lonavala',[18.7546,73.4072]]]);
for(const [,lat,lon,n] of region.places){
 if(!places.has(n.toLowerCase()))places.set(n.toLowerCase(),[lat,lon]);
 const option=document.createElement('option');option.value=n;$('places').append(option);
}
const map=L.map('map',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.5,maxZoom:18,minZoom:3,preferCanvas:true,zoomAnimation:false,scrollWheelZoom:false}).setView([18.63,73.64],10);
L.control.zoom({position:'bottomleft'}).addTo(map);
L.control.attribution({prefix:false}).addTo(map).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · OSRM');
const local=corridorLayer(region).addTo(map);
const routeGroup=L.layerGroup().addTo(map),sampleGroup=L.layerGroup().addTo(map);
const savedBounds=L.latLngBounds([18.31,73.16],[18.97,74.09]);
let raster=null,rasterErrors=0,hasTiles=false;
function mapStatus(){
 const inRegion=savedBounds.contains(map.getCenter());
 let hint='';
 if(raster&&rasterErrors)hint='Some street tiles unavailable. Saved coverage is limited to the Pune region.';
 else if(!raster&&!inRegion)hint='Outside saved map. Enable street tiles while parked for local roads.';
 else if(!raster&&map.getZoom()>13)hint='Saved major roads only. Street detail requires the online map.';
 text('tileNote',hint);show('tileNote',!!hint);
 text('mapSource',raster?(hasTiles?'OSM street map':'Requesting street tiles…'):(inRegion?'Saved map · 18 Dec 2026':'No local street coverage'));
}
map.on('moveend',mapStatus);
$('tiles').onchange=()=>{
 if(raster){raster.off();map.removeLayer(raster);raster=null}
 hasTiles=false;rasterErrors=0;
 if($('tiles').checked){
  raster=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,zIndex:150,keepBuffer:0,updateWhenIdle:true,referrerPolicy:'strict-origin-when-cross-origin'});
  raster.on('tileload',()=>{hasTiles=true;mapStatus()}).on('tileerror',()=>{rasterErrors++;mapStatus()});
  raster.addTo(map);
 }
 mapStatus();
};
let alternatives=[saved],route=saved,names=['Pune','Lonavala'],selected=0,points=[],trip=false,tracking=false;
let sampleEpoch=0,weatherEpoch=0,planEpoch=0,geoEpoch=0,fetchWx,fetchRoute,fetchPlan,lastOSRM=-Infinity;
let lastWx=null,lastFix=null,lastGood=null,watch=null,following=false,dot,accuracy,oldCheck=0,oldWx=0,weatherBusy=false,routeExpiry=0;
let gate=E.alertGate();
function pin(p,label,title,kind='',below=false){
 const div=document.createElement('div');div.className='pin '+kind;div.textContent=label;
 if(title){const el=document.createElement('span');el.className='pinlabel'+(below?' below':'');el.textContent=title;div.appendChild(el)}
 return L.marker(p,{icon:L.divIcon({html:div,className:'marker',iconSize:[28,28],iconAnchor:[14,14]}),title:title||label,keyboard:!!title});
}
function fit(){following=false;map.fitBounds(L.latLngBounds(route.points),{paddingTopLeft:[54,58],paddingBottomRight:[54,58],maxZoom:15,animate:false});mapStatus()}
$('fit').onclick=fit;
map.on('dragstart',()=>{following=false});
$('follow').onclick=()=>{if(lastFix){following=true;map.setView(lastFix,Math.max(12,map.getZoom()))}};
let snapshot=null;
$('briefBtn').onclick=async()=>{
 if(!snapshot||Date.now()>routeExpiry)return clearSamples('Refresh the forecast first.');
 const payload=JSON.stringify({...snapshot,language:$('lang').value}),epoch=sampleEpoch;
 if(document.body.dataset.static){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
  link.download='frost-forecast.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500);
  text('briefText','Forecast values only. Run python RUN_TRIP_BRIEF.py frost-forecast.json in the project folder within 15 minutes.');return;
 }
 $('briefBtn').disabled=true;text('briefText','Running two tools locally…');
 try{
  const res=await fetch('/api/trip-brief',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
  const d=await res.json();
  if(!res.ok||!d.tool_verified||d.sdk_tool_results!==2)throw Error(d.error||'SDK execution not verified.');
  if(epoch===sampleEpoch)text('briefText','Strands '+d.sdk_version+' · 2 tools verified · '+d.response);
 }catch(e){if(epoch===sampleEpoch)text('briefText',e.message)}
 finally{$('briefBtn').disabled=false}
};
function clearSamples(note){
 snapshot=null;show('aws',false);$('compared').replaceChildren();$('compare').disabled=false;text('briefText','');
 sampleEpoch++;fetchRoute?.abort();sampleGroup.clearLayers();$('samples').replaceChildren();routeExpiry=0;$('checkRoute').disabled=false;
 text('routeInfo',note||'Check five places at estimated arrival times. The model can miss local fog.');
}
function redraw(){
 routeGroup.clearLayers();clearSamples();route=alternatives[selected];points=E.samples(route.points);
 alternatives.forEach((r,i)=>{
  if(i!==selected)L.polyline(r.points,{color:'#839baa',weight:5,opacity:.9,dashArray:'7 7'}).addTo(routeGroup);
 });
 L.polyline(route.points,{color:'#031823',weight:9,opacity:.84}).addTo(routeGroup);
 L.polyline(route.points,{color:'#66e1ff',weight:5,opacity:1}).addTo(routeGroup);
 const compact=s=>s.includes(',')?'Pin':s;
 pin(points[0],'A',compact(names[0]),'',true).addTo(routeGroup);
 pin(points[4],'B',compact(names[1]),'endpt').addTo(routeGroup);
 text('routeTitle',compact(names[0])+' → '+compact(names[1]));
 text('routeSource',route===saved?'SAVED ROAD ROUTE':'OSRM ROAD ROUTE');
 text('roadSummary',(route.distance/1000).toFixed(1)+' km · ~'+Math.round(route.duration/60)+' min · no traffic data');
 $('alternatives').replaceChildren();show('alternatives',alternatives.length>1);show('compare',alternatives.length>1);
 alternatives.forEach((r,i)=>{
  const b=document.createElement('button');b.className='ghost';b.textContent='Route '+(i+1)+' · '+(r.distance/1000).toFixed(1)+' km';b.setAttribute('aria-pressed',i===selected);
  b.onclick=()=>{selected=i;redraw()};$('alternatives').append(b);
 });
 fit();resetWeather();if($('weather').checked)updateWeather(true);
}
function restore(){alternatives=[saved];selected=0;names=['Pune','Lonavala'];$('from').value=names[0];$('to').value=names[1];redraw()}
$('openInfo').onclick=()=>$('info').showModal();$('closeInfo').onclick=()=>$('info').close();
$('plan').onclick=()=>{text('planError','');$('routing').checked=false;$('planner').showModal()};
$('closePlan').onclick=()=>$('planner').close();
$('planner').onclose=()=>{planEpoch++;fetchPlan?.abort();$('routing').checked=false;$('buildRoute').disabled=false;$('locate').disabled=false};
$('restore').onclick=()=>{restore();$('planner').close()};
$('swap').onclick=()=>{const a=$('from').value;$('from').value=$('to').value;$('to').value=a};
$('routing').onchange=()=>{if(!$('routing').checked){planEpoch++;fetchPlan?.abort();$('buildRoute').disabled=false;$('locate').disabled=false;text('planError','Request permission off.')}};
$('locate').onclick=()=>{
 const epoch=++planEpoch;fetchPlan?.abort();$('buildRoute').disabled=false;
 if(!navigator.geolocation||!isSecureContext){text('planError','Location needs HTTPS or localhost.');return}
 $('locate').disabled=true;text('planError','Getting one position…');
 const failed=()=>{if(epoch===planEpoch){$('locate').disabled=false;text('planError','Location denied or inaccurate. Select a saved place.')}};
 navigator.geolocation.getCurrentPosition(fix=>{
  if(epoch!==planEpoch)return;
  if(!E.usableGPS(fix,Date.now()))return failed();
  $('from').value=fix.coords.latitude.toFixed(5)+', '+fix.coords.longitude.toFixed(5);
  text('planError','Location added. Endpoints are shared only when you request a route.');$('locate').disabled=false;
 },failed,{enableHighAccuracy:true,timeout:15000,maximumAge:10000});
};
const fetchJSON=async(url,controller)=>{
 const id=setTimeout(()=>controller.abort(),14000);
 try{
  const r=await fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error',referrerPolicy:'strict-origin-when-cross-origin'});
  if(!r.ok)throw Error(r.status===429?'Provider busy. Try again later.':'Service unavailable ('+r.status+').');
  return await r.json();
 }finally{clearTimeout(id)}
};
$('routeForm').onsubmit=async e=>{
 e.preventDefault();if(trip||$('buildRoute').disabled)return;
 const epoch=++planEpoch;$('locate').disabled=false;
 try{
  if(!$('routing').checked)throw Error('Enable the OSRM request or use the saved route.');
  const pair=[$('from').value.trim(),$('to').value.trim()];
  const [a,b]=pair.map(q=>E.parsePoint(q,places));
  if(E.distance(a,b)<100)throw Error('Choose endpoints at least 100 m apart.');
  if(performance.now()-lastOSRM<1500)throw Error('Please wait a moment before another request.');
  lastOSRM=performance.now();$('buildRoute').disabled=true;text('planError','Looking up roads…');
  const xy=p=>p[1].toFixed(5)+','+p[0].toFixed(5);
  fetchPlan=new AbortController();
  const d=await fetchJSON('https://router.project-osrm.org/route/v1/driving/'+xy(a)+';'+xy(b)+'?overview=full&geometries=geojson&alternatives=true&steps=false',fetchPlan);
  if(epoch!==planEpoch||!$('routing').checked||trip)return;
  alternatives=E.routes(d,a,b);names=pair;selected=0;redraw();$('planner').close();
 }catch(err){if(epoch===planEpoch)text('planError',err.name==='AbortError'?'Request timed out. Previous route kept.':err.message)}
 finally{if(epoch===planEpoch)$('buildRoute').disabled=false}
};
let audio=new Audio(),utterance=null,voiceSeq=0;
window.addEventListener('replayopen',silence);
function silence(){voiceSeq++;audio.pause();if(utterance&&window.speechSynthesis)speechSynthesis.cancel();utterance=null}
function speak(key){
 if(!$('voice').checked||document.hidden||$('replayDialog')?.open===true)return;
 silence();const seq=voiceSeq,lang=$('lang').value,script=phrases[lang][key];text('voiceMessage',script);
 const fail=()=>{if(seq===voiceSeq){text('voiceDetail','Audio blocked or unavailable. Test again while parked.');text('voiceMessage',script)}};
 function clip(){
  if(seq!==voiceSeq)return;
  audio.src='/assets/voice/'+lang+'-'+key+'.mp3';
  audio.onplaying=()=>{if(seq===voiceSeq)text('voiceDetail','Playing bundled voice')};
  audio.onended=()=>{if(seq===voiceSeq)text('voiceDetail','Bundled voice · playback completed')};
  audio.play().catch(fail);
 }
 const native=window.speechSynthesis?.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().split(/[-_]/)[0]===lang);
 if(!native||!window.SpeechSynthesisUtterance)return clip();
 const u=utterance=new SpeechSynthesisUtterance(script);u.voice=native;u.lang=native.lang;u.rate=.96;
 let began=false;
 u.onstart=()=>{began=true;if(seq===voiceSeq)text('voiceDetail','Playing on-device voice')};
 u.onend=()=>{if(seq===voiceSeq)text('voiceDetail','On-device voice · playback completed')};
 u.onerror=()=>{if(!began)clip();else fail()};
 try{speechSynthesis.speak(u)}catch{clip()}
}
$('testVoice').onclick=()=>speak('test');
$('voice').onchange=()=>{silence();$('testVoice').disabled=!$('voice').checked;text('voiceDetail',$('voice').checked?'Spoken on this device':'Muted');text('voiceMessage','')};
$('lang').onchange=()=>{silence();text('voiceMessage','')};
function alertEvent(kind){if(tracking&&gate(kind,Date.now()))speak(kind)}
function wxUrl(ps){
 const q=new URLSearchParams({latitude:ps.map(p=>p[0].toFixed(2)).join(','),longitude:ps.map(p=>p[1].toFixed(2)).join(','),current:'visibility,weather_code',hourly:'visibility,weather_code',forecast_days:'2',timeformat:'unixtime',timezone:'GMT'});
 return 'https://api.open-meteo.com/v1/forecast?'+q;
}
function clearWx(label,detail){
 lastGood=null;text('wxLabel',label);text('wxVis','—');text('wxUnit','visibility');text('wxDetail',detail);text('wxAge','');show('future',false);$('brief').classList.remove('warn')
}
function resetWeather(){
 weatherEpoch++;fetchWx?.abort();lastWx=null;lastGood=null;weatherBusy=false;
 $('refresh').disabled=!$('weather').checked;
 text('wxSource',trip?'GPS AREA · MODEL FORECAST':'START · MODEL FORECAST');
 if(!$('weather').checked)clearWx('Forecast off','Enable weather to check the starting point or your GPS area.');
 else clearWx(trip?'Waiting for GPS':'Checking forecast…','No current model estimate yet.');
}
function displayWx(row){
 lastGood=row;
 const isWarning=row.level!=='none';$('brief').classList.toggle('warn',isWarning);
 const vis=metres(row.vis).split(' ');text('wxVis',vis[0]);text('wxUnit',vis[1]+' visibility');text('wxAge',time(row.time));
 text('wxLabel',row.level==='fog'?'Fog in the forecast':row.level==='low'?'Reduced visibility forecast':'No model alert');
 text('wxDetail',isWarning?'Model estimate for this area. Road conditions may differ.':'Local fog can still be present. This is an area estimate.');
 $('future').replaceChildren();show('future',row.next.length>0);
 for(const r of row.next){
  const b=document.createElement('div'),t=document.createElement('span');t.textContent=time(r.time);b.append(t,metres(r.vis));
  if(r.level!=='none')b.style.color='var(--amber)';$('future').append(b);
 }
 if(tracking)alertEvent(row.level);
}
async function updateWeather(force=false){
 if(!$('weather').checked||weatherBusy||document.hidden||(trip&&(!tracking||!lastFix)))return;
 const p=trip?lastFix:points[0],now=Date.now();
 if(!p||(!force&&!E.shouldUpdate(lastWx,p,now)))return;
 if(force&&now-oldWx<3500&&lastWx){text('ann','Please wait before refreshing again.');return}
 oldWx=now;lastWx={when:now,p};weatherBusy=true;
 const epoch=++weatherEpoch;fetchWx=new AbortController();$('refresh').disabled=true;
 clearWx('Checking forecast…','Waiting for the model estimate.');
 try{
  const data=await fetchJSON(wxUrl([p]),fetchWx);
  if(epoch!==weatherEpoch||!$('weather').checked)return;
  if(trip&&(!lastFix||E.distance(lastFix,p)>5000))throw Error('Stale location');
  displayWx(E.read(data,p,sec()));
 }catch{
  if(epoch===weatherEpoch){clearWx('Forecast unavailable','No fresh estimate. Check connectivity or try later.');alertEvent('lost')}
 }finally{if(epoch===weatherEpoch){weatherBusy=false;$('refresh').disabled=false}}
}
$('refresh').onclick=()=>updateWeather(true);
$('weather').onchange=()=>{resetWeather();clearSamples();if($('weather').checked)updateWeather(true)};
$('checkRoute').onclick=async()=>{
 if(trip)return;
 if(!$('weather').checked){text('routeInfo','Turn on Weather updates first. This check sends five approximate points to Open-Meteo.');$('weather').focus();return}
 if(Date.now()-oldCheck<8000){text('routeInfo','Please wait a few seconds before rechecking.');return}
 oldCheck=Date.now();clearSamples('Checking five points…');$('compare').disabled=$('checkRoute').disabled=true;
 const epoch=sampleEpoch;fetchRoute=new AbortController();
 try{
  const list=await fetchJSON(wxUrl(points),fetchRoute);
  if(epoch!==sampleEpoch||trip||!$('weather').checked)return;
  if(!Array.isArray(list)||list.length!==5)throw Error('Missing route data');
  const t=sec();
  let count=0,warnings=0;const snapshotRows=[];
  points.forEach((p,i)=>{
   const eta=t+route.duration*i/4;
   let r;
   try{r=E.read(list[i],p,t,eta);count++}catch{}
   snapshotRows.push(r?{vis:r.vis,code:r.code,time:r.time,eta:Math.round(eta)}:null);
   const b=document.createElement('button'),label=document.createElement('span'),stamp=document.createElement('span');
   const title=i===0?'Start':i===4?'End':Math.round(route.distance*i/4000)+' km';
   const warn=r&&r.level!=='none';if(warn){warnings++;b.className='warn'}
   label.textContent=title;stamp.textContent=r?time(r.time):'Unknown';b.append(label,r?metres(r.vis):'—',stamp);
   b.onclick=()=>{map.panTo(p);text('routeInfo',title+' · estimated arrival '+time(eta)+(r?' · model '+time(r.time)+' · '+metres(r.vis)+(r.level==='fog'?' · fog code':''):' · no fresh forecast'))};
   $('samples').append(b);
   if(i>0&&i<4)pin(p,String(i+1),'',warn?'warn':'').addTo(sampleGroup);
   if(warn)L.circleMarker(p,{radius:20,color:'#ffc46b',weight:2,fillOpacity:.15}).addTo(sampleGroup);
  });
  text('routeInfo',count+'/5 forecasts · '+warnings+' flagged. Times are model times in your device zone. Tap a point for estimated arrival. Unsampled sections are unknown.');
  routeExpiry=Date.now()+15*60000;snapshot={checked:t,samples:snapshotRows};show("aws",true);
 }catch{if(epoch===sampleEpoch)clearSamples('Route forecast unavailable. No assumptions made about visibility.')}
 finally{if(epoch===sampleEpoch)$('compare').disabled=$('checkRoute').disabled=false}
};
$('compare').onclick=async()=>{
 if(trip||alternatives.length<2)return;
 if(!$('weather').checked){text('routeInfo','Turn on Weather updates first. Comparison shares five approximate points per route.');$('weather').focus();return}
 if(Date.now()-oldCheck<8000){text('routeInfo','Please wait a few seconds before rechecking.');return}
 oldCheck=Date.now();clearSamples('Comparing route forecasts…');
 $('compare').disabled=$('checkRoute').disabled=true;
 const epoch=sampleEpoch;fetchRoute=new AbortController();
 try{
  const list=await fetchJSON(wxUrl(alternatives.flatMap(r=>E.samples(r.points))),fetchRoute);
  if(epoch!==sampleEpoch||trip||!$('weather').checked)return;
  const t=sec(),summary=E.compareForecasts(alternatives,list,t);
  summary.forEach((s,i)=>{
   const line=document.createElement('div'),label=document.createElement('b'),detail=document.createElement('small');
   label.textContent='Route '+(i+1)+' · ~'+Math.round(alternatives[i].duration/60)+' min';
   detail.textContent=s.covered? s.flagged+' flagged · '+s.unknown+' missing · min '+metres(s.lowest):'5 missing · no estimate';
   line.append(label,detail);$('compared').append(line);
  });
  text('routeInfo','Checked '+time(t)+' · five estimates per route. Unsampled sections remain unknown. Fewer flags do not establish a safer route.');
  routeExpiry=Date.now()+900000;
 }catch{if(epoch===sampleEpoch)clearSamples('Comparison unavailable. No road conditions inferred.')}
 finally{if(epoch===sampleEpoch)$('compare').disabled=$('checkRoute').disabled=false}
};
let lastFixTime=0,started=0;
function removeLocation(){
 if(dot){map.removeLayer(dot);dot=null}
 if(accuracy){map.removeLayer(accuracy);accuracy=null}
 lastFix=null;lastFixTime=0;show('follow',false)
}
function state(label,ok=false){text('state',label);$('state').parentElement.classList.toggle('activeGPS',ok)}
function loseGPS(reason){
 if(!tracking)return;
 const hadFix=!!lastFix;
 removeLocation();resetWeather();state('GPS unavailable');text('gpsDetail',reason);
 if(hadFix||Date.now()-started>10000)alertEvent('gps');
}
function receiveFix(fix){
 if(!tracking)return;
 if(!E.usableGPS(fix,Date.now())){loseGPS('Location is old or inaccurate. Area updates paused.');return}
 if(lastFixTime&&fix.timestamp<lastFixTime)return;
 const c=fix.coords,first=!lastFix;
 lastFix=[c.latitude,c.longitude];lastFixTime=fix.timestamp;
 state('GPS active',true);show('follow',true);
 if(!dot){
  accuracy=L.circle(lastFix,{radius:c.accuracy,weight:1,color:'#60c4fc',fillOpacity:.11}).addTo(map);
  dot=L.circleMarker(lastFix,{color:'white',fillColor:'#278bfd',fillOpacity:1,weight:3,radius:9}).addTo(map);
 }else{dot.setLatLng(lastFix);accuracy.setLatLng(lastFix).setRadius(c.accuracy)}
 if(following)map.setView(lastFix,first?Math.max(12,map.getZoom()):map.getZoom(),{animate:false});
 const speed=Number.isFinite(c.speed)&&c.speed>=0?' · GPS speed '+Math.round(c.speed*3.6)+' km/h':'';
 text('gpsDetail','GPS accuracy ±'+Math.round(c.accuracy)+' m'+speed+' · '+time(lastFixTime/1000));
 if(lastWx&&E.distance(lastFix,lastWx.p)>5000&&lastGood){
  clearWx('Area changed','Waiting for a forecast for the new location.');alertEvent('lost')
 }
 updateWeather();
}
function suspend(){
 geoEpoch++;tracking=false;
 if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
 removeLocation();silence();resetWeather();text('voiceMessage','');
}
function startWatch(){
 if(!trip||document.hidden)return;
 const epoch=++geoEpoch;tracking=true;started=Date.now();following=true;
 state('Finding GPS');text('gpsDetail','Waiting for an accurate location…');
 try{
  watch=navigator.geolocation.watchPosition(f=>{if(epoch===geoEpoch)receiveFix(f)},err=>{
   if(epoch!==geoEpoch)return;
   if(err.code===1){endTrip('Location permission denied. Allow it in browser settings while parked.');return}
   loseGPS('Position unavailable. Waiting for a reliable fix.');
  },{enableHighAccuracy:true,maximumAge:10000,timeout:18000});
 }catch{endTrip('Location is unavailable in this browser. Try opening the HTTPS page directly.')}
}
function endTrip(message='Trip ended. GPS stopped.'){
 trip=false;suspend();document.body.classList.remove('running');show('end',false);show('start',true);
 text('pageHeading','Plan your trip');text('context','Set up while parked. Keep this page visible for GPS and spoken updates.');
 state('Location off');text('gpsDetail',message);text('ann','');
 if($('weather').checked)clearWx('Trip ended','Refresh to check the route starting point.');
 $('tiles').checked=false;$('tiles').onchange();map.invalidateSize();fit();
}
$('start').onclick=()=>{
 if(trip)return;
 if(!navigator.geolocation||!isSecureContext){text('gpsDetail','GPS requires location access over HTTPS or localhost.');return}
 trip=true;document.body.classList.add('running');gate=E.alertGate();clearSamples();resetWeather();
 text('pageHeading','Trip active');text('context','Keep this page in the foreground. Alerts pause if the screen locks.');
 text('ann',$('weather').checked?'Forecast updates follow your GPS area, independent of the selected route.':'Weather is off. GPS only, no fog alerts.');
 show('start',false);show('end',true);map.invalidateSize();window.scrollTo(0,0);
 speak('start');startWatch();
};
$('end').onclick=()=>endTrip();
$('clear').onclick=()=>{endTrip('Session cleared.');$('weather').checked=false;$('routing').checked=false;$('lang').value='hi';$('voice').checked=true;$('voice').onchange();restore();window.scrollTo(0,0)};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  silence();
  if(trip){suspend();state('Paused');text('gpsDetail','Monitoring paused while hidden.');if($('weather').checked)clearWx('Monitoring paused','Waiting for a fresh GPS fix on return.')}
 }else if(trip&&!tracking){startWatch()}
 else if(!trip&&lastGood&&sec()-lastGood.time>1800){clearWx('Forecast expired','Refresh to get a new model estimate.')}
});
window.addEventListener('pagehide',()=>{silence();if(trip)suspend()});
window.addEventListener('pageshow',()=>{if(trip&&!tracking&&!document.hidden)startWatch()});
window.addEventListener('offline',()=>{
 clearSamples('Connection lost. Route forecasts unavailable.');
 if($('weather').checked){resetWeather();clearWx('Offline','No current weather data.');alertEvent('lost')}
});
window.addEventListener('online',()=>{if(tracking&&lastFix)updateWeather()});
setInterval(()=>{
 if(routeExpiry&&routeExpiry<Date.now())clearSamples('Previous snapshot expired. Check the forecast again while parked.');
 if(tracking){
  if(lastFix&&Date.now()-lastFixTime>45000)loseGPS('GPS fix expired. Monitoring paused.');
  else if(!lastFix&&Date.now()-started>20000)loseGPS('No reliable GPS fix. Monitoring paused.');
  else if(lastFix&&navigator.onLine)updateWeather();
 }
 if(lastGood&&sec()-lastGood.time>1800){clearWx('Forecast expired','No current model estimate.');alertEvent('lost')}
},5000);
new ResizeObserver(()=>map.invalidateSize()).observe($('map'));
restore();
if('serviceWorker'in navigator)navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
})().catch(()=>{document.getElementById('ann').textContent='Trip map could not load. Reconnect and reload while parked.'});
