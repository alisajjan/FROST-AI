/* One renderer for the interactive in-app replay and offline video export. */
(function(root){
'use strict';
const duration=62, audio=[[.25,'en-start'],[16.4,'mr-low'],[25,'hi-fog'],[34,'en-lost']];
function create(canvas,buffer,region,route,archived,proof,E){
 const ctx=canvas.getContext('2d'),c=buffer.getContext('2d'),W=1280,H=720;
 const primary='#f1f8fd',dim='#aac3d4',blue='#73dfff',good='#84efd1',warn='#ffd080';
 const font=(size,weight=500)=>weight+' '+size+'px Inter, Arial, sans-serif';
 function label(d,value,x,y,size,color=primary,bold=550,align='left'){
  d.textAlign=align;d.font=font(size,bold);d.fillStyle=color;d.fillText(value,x,y);
 }
 function rect(d,x,y,w,h,r,color){
  d.fillStyle=color;d.beginPath();d.roundRect(x,y,w,h,r);d.fill();
 }
 function circ(d,x,y,r,col){d.fillStyle=col;d.beginPath();d.arc(x,y,r,0,2*Math.PI);d.fill()}
 function wrap(value,x,y,width,size,color=dim,weight=500){
  ctx.font=font(size,weight);let line='';
  for(const word of value.split(' ')){
   if(line&&ctx.measureText(line+' '+word).width>width){label(ctx,line,x,y,size,color,weight);y+=size*1.38;line=''}
   line+=(line?' ':'')+word;
  }
  label(ctx,line,x,y,size,color,weight);
 }
 const project=([lat,lon])=>[423+(lon-73.63)*1240,290-(lat-18.64)*1309];
 const points=E.samples(route.points).map(project);
 const path=route.points.map(project);
 const dist=[0];for(let i=1;i<path.length;i++)dist.push(dist[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 function position(t){
  const d=dist.at(-1)*Math.min(1,Math.max(0,t));
  const i=Math.max(1,dist.findIndex(n=>n>=d)),a=path[i-1],b=path[i],u=(d-dist[i-1])/(dist[i]-dist[i-1]||1);
  return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
 }
 function line(d,xy,col,w){
  d.beginPath();xy.forEach(([x,y],i)=>i?d.lineTo(x,y):d.moveTo(x,y));
  d.lineWidth=w;d.strokeStyle=col;d.stroke();
 }
 function paint(k,color,width=0){
  c.beginPath();
  for(const row of region.features[k])row.forEach(([a,b],i)=>{
   const [x,y]=project([18+b/1e5,73+a/1e5]);i?c.lineTo(x,y):c.moveTo(x,y)
  });
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 c.fillStyle='#09131e';c.fillRect(0,0,W,H);
 c.save();c.beginPath();c.roundRect(32,88,762,451,20);c.clip();c.fillStyle='#112835';c.fillRect(30,85,768,460);
 paint('f','#144338');paint('u','#203945');paint('w','#18608b');paint('r','#2a7092',1.6);
 paint('t','#2e4552',.7);paint('s','#425e6b',1.1);paint('p','#526d79',1.45);paint('h','#63828b',2.4);
 for(const [type,lat,lon,name] of region.places){
  if(!['Chakan','Paud','Khadki','Pimpri-Chinchwad','Lavasa'].includes(name))continue;
  const [x,y]=project([lat,lon]);label(c,name,x,y+(name==='Talegaon Dabhade'?45:24),15,'#b3cbd2',550,'center');
 }
 c.lineJoin='round';c.lineCap='round';line(c,path,'#08141f',12);line(c,path,blue,5);
 c.restore();rect(c,812,88,436,451,20,'#102331');
 label(c,'FROST',36,55,31,primary,800);label(c,'AI',149,55,31,blue,800);
 label(c,'Pune  /  Lonavala     ·     '+(route.distance/1000).toFixed(1)+' km',214,53,21,dim,550);
 label(c,'ALI SAJJAN     /     WINTER HACKS',1243,51,16,good,700,'right');
 rect(c,32,555,1216,120,18,'#10202d');
 label(c,'© OpenStreetMap contributors · OSRM     /     Weather data by Open-Meteo · CC BY 4.0',35,705,15,dim);
 label(c,'Forecast prototype  ·  No road-level detection',1245,705,15,dim,500,'right');
 const summary=proof.result,counts=summary.tool_calls[0].result;
 if(!summary.tool_verified||summary.sdk_tool_results!==2)throw Error('Recorded SDK proof missing');
 return function draw(t){
  ctx.drawImage(buffer,0,0);
  const current=t<7?0:t<16?1:t<24.5?2:t<33.5?3:t<41?4:t<52?5:6;
  const syn=current>=2;
  const row=syn?proof.input.samples:archived.samples;
  const head=(s,col=blue)=>label(ctx,s,840,135,17,col,750);
  const main=(s,col=primary,size=32)=>label(ctx,s,840,196,size,col,740);
  const body=s=>wrap(s,840,244,372,22);
  const bottom=(title,desc)=>{
   label(ctx,title,57,600,29,primary,740);
   wrap(desc,57,640,1162,21,'#bcd2df');
  };
  const routeProgress=current<2?0:current===2?.25+(t-16)/8.5*.25:current===3?.5+(t-24.5)/9*.25:current===4?.75+(t-33.5)/7.5*.25:1;
  const [cx,cy]=position(routeProgress);const pulse=(t%1.5)/1.5;
  ctx.save();ctx.beginPath();ctx.roundRect(32,88,762,451,20);ctx.clip();
  if(syn&&current<=4){
   const fog=ctx.createRadialGradient(cx,cy,5,cx,cy,124);
   fog.addColorStop(0,'rgba(235,245,251,.30)');fog.addColorStop(1,'rgba(210,232,238,0)');ctx.fillStyle=fog;ctx.fillRect(32,88,762,451);
  }
  points.forEach(([x,y],i)=>{
   if(!current&&i!==0&&i!==4)return;
   const d=row[i],col=!d?'#aabbca':(d.vis<1000||[45,48].includes(d.code))?warn:blue;
   circ(ctx,x,y,12,'#061723');circ(ctx,x,y,8,col);
   const v=!d?'Missing':d.vis>=1000?(d.vis/1000).toFixed(1)+' km':d.vis+' m';
   const l=i===0?'Pune':i===4?'Lonavala':'';
   if(l)label(ctx,l,i===0?x+48:x,i===0?y+6:y-24,20,primary,750,'center');
   if(current){
    const b=i===0||i===2?-55:22;
    rect(ctx,x-49,y+b,98,33,8,'#081721');
    label(ctx,v,x,y+b+23,17,col,700,'center');
   }
  });
  if(current!==1&&current<5){
   ctx.globalAlpha=.45*(1-pulse);circ(ctx,cx,cy,23+22*pulse,good);ctx.globalAlpha=1;
   circ(ctx,cx,cy,14,'white');circ(ctx,cx,cy,10,'#138e95');
  }
  ctx.restore();
  rect(ctx,53,493,718,34,8,'#05141fe8');
  label(ctx,current===0?'SAVED ROAD GEOMETRY   /   OSRM':current===1?'ARCHIVED MODEL DATA   /   19 DEC 2026':'SYNTHETIC CONDITIONS   /   GPS OFF',68,516,16,syn?warn:good,730);
  if(current===0){
   head('WINTER COMMUTE');main('Before you leave');
   body('A single city forecast can miss a change in visibility along a winter route.');
   label(ctx,'Real road geometry',840,414,24,good,700);
   label(ctx,'Audio on this device',840,459,24,good,700);
   bottom('What if the fog is halfway home?','FROST checks the route before departure and can speak forecast alerts during a trip.');
  }else if(current===1){
   head('SAVED OPEN-METEO RESPONSE');main('5 forecast points');body('Each sample uses an estimated arrival time. Actual fog can vary between points.');
   row.forEach((v,i)=>{const x=841+i*76;rect(ctx,x,460-v.vis/150,48,v.vis/150,6,'#2588a8');label(ctx,(v.vis/1000).toFixed(1),x+24,487,17,primary,650,'center')});
   bottom('The forecast follows the route.','Archived estimates in kilometres. GPS, street tiles, weather checks and road routing each require permission.');
  }else if(current<=4){
   const r=row[current-1],alert=current===2?'Low visibility':current===3?'Fog forecast':'Data missing';
   head('ALERT REPLAY   /   '+['','','MARATHI','HINDI','ENGLISH'][current],warn);
   main(r?r.vis+' m':'Unknown',warn,40);
   body(current===2?'Simulated visibility dropped below the prototype alert threshold.':current===3?'Weather code 45 triggers the fog voice alert.':'No forecast was available. FROST announces the gap.');
   label(ctx,alert,840,411,25,primary,740);
   for(let j=0;j<36;j++){const h=6+Math.abs(Math.sin(t*4.9+j*.39)*Math.sin(t*6.2+j*.73))*48;rect(ctx,842+10*j,467-h/2,5,h,3,good)}
   bottom(['','','Hear the warning without checking the screen.','The forecast can miss road-level fog.','A missing forecast stays unknown.'][current],
   ['','','Marathi audio · The model suggests reduced visibility. Road conditions may differ.','Hindi audio · Fog is possible in the area. Road conditions may differ.','English audio · Current weather information is unavailable.'][current]);
  }else{
   if(current===6){
    rect(ctx,32,88,762,451,20,'#081923');
    label(ctx,'REPRODUCE THE DEMO   /   PYTHON',65,136,18,good,730);
    label(ctx,'$ python RUN_JUDGE_DEMO.py',65,193,29,primary,700);
    label(ctx,'Selected fields from the recorded result',65,249,22,dim);
    const keys=['runtime','sdk_version','sdk_tool_results','tool_verified','llm_inference_performed'];
    keys.forEach((key,i)=>{
     ctx.textAlign='left';ctx.font='21px monospace';ctx.fillStyle=blue;
     ctx.fillText(JSON.stringify(key)+': '+JSON.stringify(summary[key]),65,300+i*47);
    });
   }
   head('RECORDED LOCAL SDK RUN',good);main('AWS Strands '+summary.sdk_version,primary,28);
   summary.tool_calls.forEach((call,i)=>{
    const y=227+i*96;rect(ctx,839,y,382,79,10,'#0a1923');
    label(ctx,call.tool+'()',856,y+30,21,blue,700);
    label(ctx,i===0?counts.covered+'/5 present   ·   '+counts.signals+' flagged   ·   '+counts.unknown+' missing':'Explains incomplete coverage',856,y+59,17,primary);
   });
   label(ctx,'2 tool results verified',840,461,22,good,720);
   label(ctx,'Rule-based provider · No cloud call',840,499,18,dim);
   if(current===5)bottom('Two local tools explain what the forecast missed.',summary.response);
   else bottom('Try it while parked.','The real trip uses foreground GPS. This demo replays simulated movement and a recorded Strands run.');
  }
  rect(ctx,32,550,1216*Math.max(.001,t/duration),3,1,good);
 };
}
const api={duration,audio,create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FrostReplay=api;
})(globalThis);
