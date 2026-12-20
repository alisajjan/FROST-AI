/* FROST v2 visual command center: all drawing and interactions run locally.
   Fictional map geometry is intentionally not a geographical or road dataset. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const COLORS=['#efb36c','#59e0c5','#6cb9fb'];
const demoPaths=[
 [[105,116],[162,155],[215,180],[262,222],[305,235],[365,217],[425,247],[475,290],[540,315],[605,331],[665,365],[718,430]],
 [[105,116],[155,84],[217,89],[269,71],[333,103],[390,115],[450,96],[504,131],[577,165],[632,217],[676,296],[718,430]],
 [[105,116],[118,202],[159,261],[221,290],[252,338],[330,365],[395,349],[458,395],[524,402],[592,433],[657,449],[718,430]]
];
const places=[{name:'Northgate',x:105,y:116},{name:'Southport',x:718,y:430},{name:'Ridge pass',x:450,y:96},{name:'River valley',x:305,y:235},{name:'Old town',x:330,y:365}];
let routeRows=[],geometry=demoPaths,selected=0,mode='demo',showFog=true,zoom=1,panX=0,panY=0,focused=null,drag=null;
const map=$('routeMap'),m=map.getContext('2d'),road=$('roadScene'),c=road.getContext('2d');
let mapW=0,mapH=0,roadW=0,roadH=0,transform={s:1,x:0,y:0};
function resize(canvas,ctx){const b=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(b.width*ratio));canvas.height=Math.max(1,Math.round(b.height*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);return [b.width,b.height]}
function line(ctx,pts,color,width,dash=[]){if(!pts.length)return;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.setLineDash([])}
function poly(ctx,pts,fill){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
function rng(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
function label(ctx,text,x,y,color='#9eb9c9',font='12px system-ui'){ctx.font=font;ctx.fillStyle=color;ctx.fillText(text,x,y)}
function glow(ctx,x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function background(ctx){
 ctx.fillStyle='#173138';ctx.fillRect(-2000,-2000,5000,5000);
 poly(ctx,[[0,0],[400,0],[450,140],[333,220],[250,192],[167,290],[0,250]],'#1b3a3c');
 poly(ctx,[[516,0],[800,0],[800,500],[680,500],[610,410],[620,280],[520,190]],'#213c3d');
 poly(ctx,[[0,340],[185,285],[345,410],[450,500],[0,500]],'#273c38');
 poly(ctx,[[256,0],[299,0],[321,62],[302,136],[351,181],[340,258],[396,322],[390,500],[355,500],[354,347],[311,280],[316,197],[266,134]],'#233b3b');
 // Cartographic contour lines are procedural terrain styling, not measured elevation.
 for(let i=0;i<13;i++){const pts=[];for(let j=0;j<=36;j++){let a=j/36*Math.PI*2,r=25+i*11,dist=r*(1+.12*Math.sin(a*3+i*.3));pts.push([520+dist*Math.cos(a)*1.55,120+dist*Math.sin(a)*.76])}line(ctx,pts,'#55706950',.85)}
 for(let i=0;i<10;i++){const pts=[];for(let j=0;j<=30;j++){let a=j/30*Math.PI*2,r=18+i*12;pts.push([170+r*Math.cos(a)*1.3,380+r*Math.sin(a)*.8+9*Math.sin(a*3+i)])}line(ctx,pts,'#55756852',.9)}
 const water=[[10,200],[92,208],[155,193],[222,214],[277,238],[335,258],[400,258],[463,297],[514,301],[588,335],[642,368],[710,390],[800,383]];
 line(ctx,water,'#203c52',14);line(ctx,water,'#397b98',8);line(ctx,water,'#508fa4',1.4);
 const rand=rng(4721);
 for(let i=0;i<90;i++){const x=rand()*800,y=rand()*500;ctx.fillStyle='#76908914';ctx.fillRect(x,y,3+rand()*9,3+rand()*7)}
 // Local street lattice and blocks: fictional town and forest roads.
 for(const [cx,cy] of [[106,116],[717,428],[330,365],[220,272]]){
  for(let j=-3;j<=3;j++){line(ctx,[[cx-46,cy+j*12],[cx+48,cy+j*12]],'#5f7071',1.5);line(ctx,[[cx+j*13,cy-45],[cx+j*13,cy+45]],'#5f7071',1.5)}
  for(let a=-3;a<3;a++)for(let b=-3;b<3;b++){ctx.fillStyle='#324b4b';ctx.fillRect(cx+a*13+2,cy+b*12+2,8,7)}
 }
 for(const p of [[[0,65],[95,116],[122,201],[220,290],[330,365],[410,497]],[[0,310],[118,260],[262,222],[390,115],[420,0]],[[300,500],[330,365],[425,247],[504,131],[560,0]],[[800,165],[632,217],[540,315],[524,402],[515,500]],[[800,440],[718,430],[605,331],[505,275],[365,217]]]){
  line(ctx,p,'#596a68',3.8);line(ctx,p,'#293f41',2)
 }
 label(ctx,'R I D G E  R E S E R V E',340,43,'#a4bfbd80','10px system-ui');label(ctx,'RIVER VALLEY',237,268,'#b4d4d381','10px system-ui');label(ctx,'OLD TOWN',266,350,'#b5cbbf99','10px system-ui');
}
function drawMap(){
 if(!mapW||!mapH)return;
 m.clearRect(0,0,mapW,mapH);m.fillStyle='#173138';m.fillRect(0,0,mapW,mapH);
 const s=Math.min(mapW/800,mapH/500)*zoom,x=(mapW-800*s)/2+panX,y=(mapH-500*s)/2+panY;transform={s,x,y};
 m.save();m.translate(x,y);m.scale(s,s);
 if(mode==='demo'){background(m);
  if(showFog){glow(m,300,230,165,'rgba(242,183,113,.37)');glow(m,480,282,123,'rgba(227,169,103,.27)');glow(m,440,105,152,'rgba(84,207,190,.23)');glow(m,335,365,120,'rgba(95,161,219,.22)')}
 }else{
  m.fillStyle='#142b39';m.fillRect(-1200,-1200,3200,2400);for(let x=0;x<800;x+=50)line(m,[[x,0],[x,500]],'#314855',1);for(let y=0;y<500;y+=50)line(m,[[0,y],[800,y]],'#314855',1);
  label(m,'GEOGRAPHIC ROUTE GEOMETRY · NO BASEMAP',80,40,'#9fb6c7','14px system-ui');
 }
 // draw non-selected routes first; outline and bright route allow precise hit testing.
 const order=geometry.map((_,i)=>i).filter(i=>i!==selected).concat(selected);
 for(const i of order){const p=geometry[i];if(!p||p.length<2)continue;const color=COLORS[i%3];line(m,p,'#071623',i===selected?12:8);line(m,p,color,i===selected?7:4.5,i===selected?[]:[11,5]);if(i===selected)line(m,p,'#d3f3ff',1.1)}
 const endpoints=geometry[0]||[];if(endpoints.length){for(const [idx,p] of [endpoints[0],endpoints[endpoints.length-1]].entries()){const [x0,y0]=p;m.beginPath();m.arc(x0,y0,12,0,Math.PI*2);m.fillStyle=idx?'#92dbf3':'#e2f9ff';m.fill();m.strokeStyle='#0a1b2b';m.lineWidth=3;m.stroke();m.beginPath();m.arc(x0,y0,4,0,Math.PI*2);m.fillStyle='#0c4a62';m.fill();label(m,mode==='demo'?(idx?'Southport':'Northgate'):(idx?'Destination':'Origin'),x0+(idx?-86:15),y0+(idx?25:-14),'#e7f8fe','bold 15px system-ui')}}
 if(mode==='demo'){for(const p of places.slice(2)){m.beginPath();m.arc(p.x,p.y,4,0,Math.PI*2);m.fillStyle='#d0e5df';m.fill();label(m,p.name,p.x+9,p.y-10,'#d2e6e4','12px system-ui')}}
 if(focused){m.beginPath();m.arc(focused.x,focused.y,21,0,Math.PI*2);m.strokeStyle='#fff';m.lineWidth=2;m.stroke()}
 m.restore();label(m,'N',mapW-26,140,'#cbe4ef','bold 11px system-ui');line(m,[[mapW-22,154],[mapW-22,145]],'#cbe4ef',2);label(m,mode==='demo'?'FICTIONAL MAP':'COORDINATE PLOT',11,mapH-45,'#c2d8e39a','9px system-ui');
}
function routeLabel(i){return routeRows[i]||{id:String.fromCharCode(65+i),name:'Route '+(i+1),distance_km:0,duration_min:0,visibility_m:null}}
function choose(index,apply=true){if(!Number.isInteger(index)||index<0||index>=geometry.length)return;selected=index;focused=null;const r=routeLabel(index);
 const card=$('routeCards');for(const [i,el] of Array.from(card.querySelectorAll('.route-card')).entries()){el.classList.toggle('selected',i===index);el.setAttribute('aria-pressed',String(i===index))}
 if(mode==='demo'){ $('routeDetail').textContent=r.name+' · assumed '+r.visibility_m+' m visibility · '+r.speed_kmh+' km/h simulated speed · '+r.stopping_distance_m+' m stopping distance. Fictional, not route safety advice.';
 if(apply){$('v').value=r.visibility_m;$('s').value=r.speed_kmh;updatePhysics()}}
 else{$('routeDetail').textContent='Actual geometry · '+r.distance_km+' km · '+r.duration_min+' min provider estimate · fog exposure unknown; not navigation advice.';}
 drawMap();
}
function makeCards(){
 const wrap=$('routeCards');wrap.replaceChildren();routeRows.forEach((r,i)=>{const b=document.createElement('button');b.className='route-card';b.type='button';b.setAttribute('aria-pressed',String(i===selected));const a=document.createElement('span');a.className='route-number';a.style.color=COLORS[i%3];a.textContent=mode==='demo'?'ROUTE '+r.id:'ROAD '+r.id;const name=document.createElement('strong');name.textContent=r.name||'Road alternative '+r.id;const info=document.createElement('small');info.textContent=r.distance_km+' km · '+r.duration_min+' min';const vis=document.createElement('small');vis.textContent=mode==='demo'?r.visibility_m+' m assumed visibility':'Fog exposure unknown';b.append(a,name,info,vis);b.onclick=()=>choose(i);wrap.append(b)});$('metricRoutes').textContent=routeRows.length+(mode==='demo'?' demo':' actual');choose(Math.min(selected,routeRows.length-1),false);
}
async function get(url,options){const r=await fetch(url,options);const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
async function loadDemo(){try{const d=await get('/api/routes');if(!d.synthetic)throw Error('Expected fictional route data');routeRows=d.routes;geometry=demoPaths;mode='demo';selected=0;showFog=true;zoom=1;panX=panY=0;focused=null;$('originSearch').value='Northgate';$('destinationSearch').value='Southport';$('mapMode').textContent='SCHEMATIC DEMO';$('mapCaption').textContent='Offline illustrative geography · not to scale';$('fogLayer').disabled=false;$('fogLayer').setAttribute('aria-pressed','true');makeCards()}catch(e){$('routeDetail').textContent=e.message}}
function setZoom(k){zoom=clamp(zoom*k,.8,3.4);drawMap()}
function findOnMap(){if(mode!=='demo'){ $('routeDetail').textContent='Use the coordinate controls for actual road geometry, or restore the demo map.';return}
 const a=$('originSearch').value.trim().toLowerCase(),b=$('destinationSearch').value.trim().toLowerCase(),fa=places.find(p=>p.name.toLowerCase()===a),fb=places.find(p=>p.name.toLowerCase()===b);
 if(!fa||!fb){$('routeDetail').textContent='Offline search supports the five fictional places in the suggestions.';return}
 if(fa.name==='Northgate'&&fb.name==='Southport'){zoom=1;panX=panY=0;choose(selected,false);return}
 focused=fb;zoom=1.6;const scale=Math.min(mapW/800,mapH/500)*zoom;panX=(400-fb.x)*scale;panY=(250-fb.y)*scale;drawMap();$('routeDetail').textContent='Focused on '+fb.name+'. Route comparison is currently defined for Northgate → Southport only.';
}
$('mapPlus').onclick=()=>setZoom(1.25);$('mapMinus').onclick=()=>setZoom(.8);$('mapReset').onclick=()=>{zoom=1;panX=panY=0;focused=null;drawMap()};$('mapSearch').onclick=findOnMap;
$('fogLayer').onclick=()=>{showFog=!showFog;$('fogLayer').setAttribute('aria-pressed',String(showFog));drawMap()};
map.addEventListener('wheel',e=>{e.preventDefault();setZoom(e.deltaY<0?1.12:.89)},{passive:false});
map.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,px:panX,py:panY,moved:false};map.setPointerCapture(e.pointerId)});
map.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;panX=drag.px+dx;panY=drag.py+dy;drawMap()});
map.addEventListener('pointercancel',()=>drag=null);
function segdist(x,y,a,b){let dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)}
map.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(moved)return;const r=map.getBoundingClientRect(),x=(e.clientX-r.left-transform.x)/transform.s,y=(e.clientY-r.top-transform.y)/transform.s;let best=Infinity,chosen=-1;geometry.forEach((p,i)=>{for(let j=1;j<p.length;j++){const d=segdist(x,y,p[j-1],p[j]);if(d<best){best=d;chosen=i}}});if(best*transform.s<18)choose(chosen)});
$('demoMap').onclick=loadDemo;
const originalRoutes=$('routes').onclick;$('routes').onclick=async()=>{await originalRoutes();await loadDemo()};
function qCoords(){return new URLSearchParams({slat:$('slat').value,slon:$('slon').value,elat:$('elat').value,elon:$('elon').value})}
$('realRoutes').onclick=async()=>{const out=$('realRouteResults');out.textContent='Fetching authorized provider…';try{const d=await get('/api/road-routes?'+qCoords());const pts=d.routes.flatMap(r=>r.geometry_latlon);if(!pts.length)throw Error('No geometry');const ys=pts.map(p=>p[0]),xs=pts.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);const cos=Math.max(.1,Math.cos(((minY+maxY)/2)*Math.PI/180)),scale=Math.min(650/Math.max((maxX-minX)*cos,1e-6),380/Math.max(maxY-minY,1e-6));geometry=d.routes.map(r=>r.geometry_latlon.map(([lat,lon])=>[400+(lon-(minX+maxX)/2)*cos*scale,250-(lat-(minY+maxY)/2)*scale]));routeRows=d.routes;mode='real';selected=0;zoom=1;panX=panY=0;showFog=false;focused=null;$('mapMode').textContent='ROAD GEOMETRY';$('mapCaption').textContent='OSRM / OpenStreetMap geometry · no basemap · fog unknown';$('fogLayer').disabled=true;makeCards();out.textContent=d.source+' · '+d.note}catch(e){out.textContent=e.message}};
// Actual physics uses precisely the existing canonical formula in offline-core.js.
let sim={visibility:90,speed:55,stop:54.3,margin:35.7},braking=null,animFrame=0,lastDraw=0;
function updatePhysics(){const visibility=Number($('v').value),speed=Number($('s').value),result=FrostOffline.evaluate(visibility,speed);sim={visibility,speed,stop:result.stopping_distance_m,margin:result.visibility_margin_m};braking=null;$('vv').textContent=visibility;$('ss').textContent=speed;$('metricVisibility').textContent=visibility+' m';$('metricStop').textContent=sim.stop.toFixed(1)+' m';$('metricMargin').textContent=sim.margin.toFixed(1)+' m';$('sceneLabel').textContent='Assumed visibility: '+visibility+' m';$('visibilityValue').textContent=visibility+' m';$('stopValue').textContent=sim.stop.toFixed(1)+' m';const scale=Math.max(50,Math.ceil(Math.max(visibility,sim.stop)/50)*50);$('scaleMax').textContent=scale+' m';$('visibilityBar').style.width=visibility/scale*100+'%';$('stopBar').style.width=sim.stop/scale*100+'%';$('animateBrake').textContent='▶ Animate braking';drawRoad(0);return result}
$('v').addEventListener('input',updatePhysics);$('s').addEventListener('input',updatePhysics);
function vehicle(ctx,x,y,w,h){let g=ctx.createLinearGradient(x-w/2,y-h,x+w/2,y);g.addColorStop(0,'#b8cfdb');g.addColorStop(.45,'#587083');g.addColorStop(1,'#35495b');ctx.fillStyle='#152532';ctx.beginPath();ctx.ellipse(x,y+h*.10,w*.58,h*.18,0,0,Math.PI*2);ctx.fill();poly(ctx,[[x-w*.43,y-h*.40],[x-w*.27,y-h*.88],[x+w*.27,y-h*.88],[x+w*.43,y-h*.40],[x+w*.5,y-h*.1],[x+w*.45,y],[x-w*.45,y],[x-w*.5,y-h*.1]],g);poly(ctx,[[x-w*.24,y-h*.82],[x+w*.24,y-h*.82],[x+w*.36,y-h*.44],[x-w*.36,y-h*.44]],'#142b3d');ctx.fillStyle='#748b9a';ctx.fillRect(x-w*.43,y-h*.35,w*.86,h*.1);ctx.fillStyle='#ed6a65';ctx.fillRect(x-w*.43,y-h*.24,w*.19,h*.11);ctx.fillRect(x+w*.24,y-h*.24,w*.19,h*.11);ctx.fillStyle='#a6bdc9';ctx.fillRect(x-w*.13,y-h*.16,w*.26,h*.08);ctx.fillStyle='#142435';ctx.fillRect(x-w*.42,y,w*.22,h*.1);ctx.fillRect(x+w*.2,y,w*.22,h*.1)}
function drawRoad(t){
 if(!roadW||!roadH)return;const W=roadW,H=roadH,hor=H*.38,cx=W*.5,far=36,bottom=H*1.05;
 const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#7492a5');sky.addColorStop(.42,'#bdcbd0');sky.addColorStop(1,'#233b48');c.fillStyle=sky;c.fillRect(0,0,W,H);
 // Layered terrain, conifers and vanishing point.
 for(let layer=0;layer<3;layer++){const r=rng(90+layer);const pts=[[0,H*.56]];for(let i=0;i<=12;i++)pts.push([W*i/12,hor-8-layer*9-r()*H*.10]);pts.push([W,H*.56]);poly(c,pts,['#557a83','#668891','#819ea8'][layer])}
 poly(c,[[0,hor],[cx-14,hor],[W*.03,H],[0,H]],'#506b64');poly(c,[[cx+14,hor],[W,hor],[W,H],[W*.97,H]],'#526b69');poly(c,[[cx-15,hor],[cx+15,hor],[W*.98,bottom],[W*.02,bottom]],'#3e4c56');
 line(c,[[cx-15,hor],[W*.03,H]],'#d4e1dd',2);line(c,[[cx+15,hor],[W*.97,H]],'#d4e1dd',2);
 let speed=sim.speed,travel=0;
 if(braking){const sec=Math.min((performance.now()-braking.start)/1000,braking.duration),v=sim.speed/3.6;const b=Math.max(0,sec-2);travel=v*Math.min(sec,2)+v*b-.5*4.905*b*b;speed=Math.max(0,(v-4.905*b)*3.6);if(sec>=braking.duration){speed=0;$('animateBrake').textContent='↻ Replay braking'}}
 $('sceneSpeed').textContent=Math.round(speed)+' km/h';
 const phase=(braking?travel/9:t*speed/110000)%1;
 for(let i=0;i<9;i++){const z=(i+phase)/9,near=z*z;const y=hor+near*(H-hor);const len=4+near*22;c.strokeStyle='#dce5e0';c.lineWidth=1+near*4;c.beginPath();c.moveTo(cx,y);c.lineTo(cx,y+len);c.stroke()}
 for(let j=0;j<11;j++){const z=j/10,near=z*z;const y=hor+near*(H-hor),w=4+near*24,h=12+near*70;for(const side of [-1,1]){const x=cx+side*(20+near*W*.55);poly(c,[[x,y-h],[x-w/2,y],[x+w/2,y]],'#315052');poly(c,[[x,y-h*.65],[x-w*.7,y+3],[x+w*.7,y+3]],'#3d605e')}}
 const visAlpha=clamp(.88-sim.visibility/580,.07,.83);let mist=c.createLinearGradient(0,hor*.1,0,H);mist.addColorStop(0,'rgba(181,201,207,'+Math.min(.94,visAlpha+.14)+')');mist.addColorStop(.45,'rgba(187,207,214,'+visAlpha+')');mist.addColorStop(1,'rgba(172,197,206,'+visAlpha*.19+')');c.fillStyle=mist;c.fillRect(0,0,W,H);
 const depth=clamp(1-sim.visibility/480,.1,.9),fy=hor+depth*depth*(H-hor);line(c,[[cx-20-depth*W*.30,fy],[cx+20+depth*W*.30,fy]],'#a3edf0',1.5,[6,6]);
 vehicle(c,cx,H*.86,Math.min(W*.29,115),Math.min(H*.29,75));
}
function loop(now){if(now-lastDraw>33){lastDraw=now;drawRoad(now)}animFrame=requestAnimationFrame(loop)}
$('animateBrake').onclick=()=>{if(sim.speed<=0){$('out').textContent='Stationary simulated vehicle.';return}braking={start:performance.now(),duration:2+sim.speed/3.6/4.905};$('animateBrake').textContent='Braking simulation…'};
const originalRun=$('run').onclick;$('run').onclick=async()=>{updatePhysics();await originalRun()};
$('judgeDemo').addEventListener('click',()=>{$('v').value=90;$('s').value=55;updatePhysics();loadDemo()});
$('strandsRun').onclick=async()=>{const out=$('strandsOutput');for(const id of ['nodeInput','nodePhysics','nodeExplain'])$(id).classList.remove('done','running');$('nodeInput').classList.add('done');$('nodePhysics').classList.add('running');$('sdkStatus').textContent='RUNNING';out.textContent='Requesting local Strands workflow…';try{const d=await get('/api/strands-agent?'+new URLSearchParams({visibility:$('v').value,speed:$('s').value,lang:$('language').value.slice(0,2)}));if(!d.tool_verified||d.sdk_tool_results!==2)throw Error('Actual SDK tool calls not verified');$('nodePhysics').classList.remove('running');$('nodePhysics').classList.add('done');$('nodeExplain').classList.add('done');$('sdkStatus').textContent='VERIFIED';out.replaceChildren();const head=document.createElement('strong');head.textContent='Verified AWS Strands SDK '+d.sdk_version+' · 2 successful tool results · No LLM inference.';out.append(head);for(const a of d.tool_calls){const line=document.createElement('p');line.textContent=a.tool+' · '+(a.result.text||JSON.stringify(a.result));out.append(line)}const n=document.createElement('p');n.textContent=d.note;out.append(n)}catch(e){$('nodePhysics').classList.remove('running');$('sdkStatus').textContent='UNAVAILABLE';out.textContent='Strands unavailable: '+e.message}};
for(const id of ['fogFile','cameraStart','cameraSelfTest','cameraCapture'])$(id).addEventListener(id==='fogFile'?'change':'click',()=>{$('cameraEmpty').style.display='none'});
const observer=new ResizeObserver(()=>{[mapW,mapH]=resize(map,m);[roadW,roadH]=resize(road,c);drawMap();drawRoad(0)});observer.observe(map);observer.observe(road);
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('nav a').forEach(n=>n.classList.remove('active'));a.classList.add('active')}));
loadDemo();updatePhysics();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)animFrame=requestAnimationFrame(loop);else $('animateBrake').addEventListener('click',()=>requestAnimationFrame(loop));window.addEventListener('pagehide',()=>cancelAnimationFrame(animFrame));
})();
