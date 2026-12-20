/* Pure trip functions. All points here use [latitude, longitude]. */
(function(root){
'use strict';
const finite=Number.isFinite;
const rad=Math.PI/180;
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(finite)&&Math.abs(p[0])<=85&&Math.abs(p[1])<=180;
function distance(a,b){
 const z=Math.sin((b[0]-a[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2;
 return 12742000*Math.asin(Math.sqrt(Math.min(1,z)));
}
function parsePoint(value,places){
 const q=value.trim().toLowerCase();
 if(places.has(q))return places.get(q);
 if(!/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(q))throw Error('Select a saved place or use latitude, longitude in decimal degrees.');
 const p=q.split(',').map(Number);
 if(!valid(p))throw Error('Coordinates outside map range.');
 return p;
}
function samples(pts){
 if(!Array.isArray(pts)||pts.length<2||!pts.every(valid))throw Error('Invalid route geometry.');
 const lengths=[0];
 for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]+distance(pts[i-1],pts[i]));
 const length=lengths.at(-1);if(length<5)throw Error('Choose two different points.');
 return [0,.25,.5,.75,1].map(t=>{
  const i=Math.max(1,lengths.findIndex(l=>l>=t*length));
  const f=(length*t-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
  return pts[i-1].map((a,j)=>a+(pts[i][j]-a)*f);
 });
}
function routes(d,a,b){
 if(d.code!=='Ok'||!Array.isArray(d.routes)||!d.routes.length)throw Error('No road route returned.');
 if(!Array.isArray(d.waypoints)||d.waypoints.length!==2||d.waypoints.some(w=>!finite(w.distance)||w.distance>1500))throw Error('An endpoint is too far from a road.');
 return d.routes.slice(0,3).map(r=>{
  if(!(r.distance>0&&r.duration>0&&finite(r.distance)&&finite(r.duration))||r.geometry?.type!=='LineString'||r.geometry.coordinates?.length>150000)throw Error('Incomplete road data.');
  const points=r.geometry.coordinates.map(p=>[p[1],p[0]]);
  const check=samples(points);
  if(distance(check[0],a)>1550||distance(check[4],b)>1550)throw Error('Route endpoints do not match the request.');
  return {distance:r.distance,duration:r.duration,points};
 });
}
function pointValue(vis,code,time){
 if(!(finite(vis)&&vis>=0&&vis<=200000&&finite(time)&&Number.isInteger(code)&&code>=0&&code<=99))throw Error('Incomplete forecast.');
 return {vis,code,time,level:code===45||code===48?'fog':vis<1000?'low':'none'};
}
function read(d,place,now,target=null){
 if(!d||!valid([d.latitude,d.longitude])||distance(place,[d.latitude,d.longitude])>60000)throw Error('Weather grid does not match.');
 const curr=d.current,hour=d.hourly;
 if(d.current_units?.visibility!=='m'||d.current_units?.time!=='unixtime'||!finite(curr?.time)||now-curr.time>1800||curr.time-now>300)throw Error('Model time missing or stale.');
 const row=pointValue(curr.visibility,curr.weather_code,curr.time);
 const at=t=>{
  if(d.hourly_units?.visibility!=='m'||d.hourly_units?.time!=='unixtime'||!Array.isArray(hour?.time))throw Error('Hourly forecast missing.');
  const i=hour.time.findIndex(x=>finite(x)&&Math.abs(x-t)<=1800);
  if(i<0)throw Error('Arrival outside forecast window.');
  return pointValue(hour.visibility[i],hour.weather_code[i],hour.time[i]);
 };
 if(target!==null)return target-now<900?row:at(target);
 const next=[];
 for(let j=1;j<=3;j++){try{next.push(at(Math.floor(now/3600)*3600+j*3600))}catch{}}
 return {...row,next};
}
// Samples are separated by road distance, with an approximate linear ETA.
function compareForecasts(routes,list,t){
 if(!Array.isArray(list)||list.length!==5*routes.length)throw Error('Incomplete response.');
 return routes.map((route,index)=>{
  const rows=samples(route.points).map((p,i)=>{
   try{return read(list[index*5+i],p,t,t+route.duration*i/4)}catch{return null}
  });
  const valid=rows.filter(Boolean);
  return {covered:valid.length,unknown:5-valid.length,flagged:valid.filter(r=>r.level!=='none').length,
   lowest:valid.length?Math.min(...valid.map(r=>r.vis)):null};
 });
}
function usableGPS(fix,now){return !!fix&&valid([fix.coords.latitude,fix.coords.longitude])&&finite(fix.coords.accuracy)&&fix.coords.accuracy>=0&&fix.coords.accuracy<=250&&finite(fix.timestamp)&&now-fix.timestamp<=45000&&fix.timestamp-now<=5000}
function shouldUpdate(last,p,now){return !last||now-last.when>=300000||(now-last.when>=60000&&distance(last.p,p)>=2000)}
function alertGate(){
 let state='',last=-Infinity;
 return (kind,now)=>{
  const prior=state;state=kind;
  if(kind==='none')return false;
  if(kind==='lost'||kind==='gps'){if(prior===kind)return false;return true}
  if(now-last<120000&&!(kind==='fog'&&prior==='low'))return false;
  if(kind===prior&&now-last<900000)return false;
  last=now;return true;
 };
}
const api={compareForecasts,distance,parsePoint,samples,routes,read,usableGPS,shouldUpdate,alertGate,valid};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FrostTrip=api;
})(globalThis);
