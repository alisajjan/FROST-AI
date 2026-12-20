/* OSM vector context, locally rendered. The online raster layer is separate. */
(function(){
'use strict';
window.corridorLayer=function(data){
 const {features,places}=data;
 const order=['city','town','suburb','village'];
 places.sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]));
 const paths={};
 for(const k of Object.keys(features)){
  paths[k]=features[k].map(p=>{
   let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   const a=p.map(([x,y])=>{
    const m=L.CRS.EPSG3857.latLngToPoint(L.latLng(18+y/1e5,73+x/1e5),0);
    minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minY=Math.min(minY,m.y);maxY=Math.max(maxY,m.y);
    return [m.x,m.y];
   });
   return {a,minX,minY,maxX,maxY};
  });
 }
 const V=L.Layer.extend({
  onAdd(map){
   this.el=L.DomUtil.create('canvas','leaflet-zoom-hide',map.getPane('tilePane'));
   this.el.style.pointerEvents='none';
   this.draw();
  },
  onRemove(){this.el.remove()},
  getEvents(){return {moveend:this.draw,resize:this.draw,viewreset:this.draw}},
  draw(){
   const map=this._map,size=map.getSize(),z=map.getZoom(),ratio=Math.min(2,devicePixelRatio||1);
   const pad=64,W=size.x+pad*2,H=size.y+pad*2,scale=2**z;
   const start=map.containerPointToLayerPoint([-pad,-pad]),origin=map.getPixelOrigin().add(start);
   const x0=origin.x,y0=origin.y;
   const el=this.el;
   L.DomUtil.setPosition(el,start);el.width=Math.round(W*ratio);el.height=Math.round(H*ratio);
   el.style.width=W+'px';el.style.height=H+'px';
   const c=el.getContext('2d');c.scale(ratio,ratio);c.fillStyle='#142a35';c.fillRect(0,0,W,H);
   c.lineCap='round';c.lineJoin='round';
   function path(k,color,width){
    c.beginPath();c.lineWidth=width||1;
    for(const f of paths[k]){
     if(f.maxX*scale<x0||f.minX*scale>x0+W||f.maxY*scale<y0||f.minY*scale>y0+H)continue;
     let init=true;
     for(const [x,y] of f.a){
      if(init)c.moveTo(x*scale-x0,y*scale-y0);else c.lineTo(x*scale-x0,y*scale-y0);
      init=false;
     }
    }
    if(width){c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
   }
   const w=Math.max(.65,Math.min(2,(z-8)/3));
   path('f','#18453f');path('u','#213945');path('w','#1e5979');path('r','#27769c',1.7*w);
   path('t','#354e59',w*.8);path('s','#455e68',w*1.1);
   c.setLineDash([2,4]);path('l','#71818a',.85*w);c.setLineDash([]);
   path('p','#526c77',w*1.5);path('h','#69818a',w*2.1);
   c.textAlign='center';c.lineWidth=3;c.strokeStyle='#132530';
   const drawn=[];
   for(const [type,lat,lon,name] of places){
    if(name==='Pune'||name==='Lonavala'||(type==='suburb'&&z<11)||(type==='village'&&z<11.6))continue;
    const pt=map.latLngToContainerPoint([lat,lon]),x=pt.x+pad,y=pt.y+pad;
    if(x<0||x>W||y<0||y>H)continue;
    c.font=order.indexOf(type)<2?'600 13px system-ui':'12px system-ui';
    const b=c.measureText(name).width/2;
    if(drawn.some(([xx,yy,bb])=>Math.abs(x-xx)<b+bb+15&&Math.abs(y-yy)<28))continue;
    drawn.push([x,y,b]);c.fillStyle=order.indexOf(type)<2?'#d1e0e7':'#9eb6c0';
    c.strokeText(name,x,y);c.fillText(name,x,y);
   }
  }
 });
 return new V();
};
})();
