/* Run actual camera.js with mock DOM/canvas/device. No physical camera or file upload. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const elements={},listeners={};
for(const name of ['fogVideo','fogCanvas','cameraResult','fogFile','cameraStart','cameraCapture','cameraStop','cameraSelfTest'])elements[name]={style:{},readyState:2,textContent:'',addEventListener:(event,fn)=>listeners[event]=fn};
function canvas(){
 const buf=new Uint8ClampedArray(320*180*4);
 const c={width:320,height:180};
 const ctx={fillStyle:'#000000',fillRect(x,y,w,h){let v=parseInt(this.fillStyle.slice(1,3),16);for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){let k=(j*320+i)*4;buf[k]=buf[k+1]=buf[k+2]=v;buf[k+3]=255;}},drawImage(src){if(src._buffer)buf.set(src._buffer)},getImageData(){return {data:buf}}};
 c.getContext=()=>ctx;c._buffer=buf;return c;
}
const target=canvas();elements.fogCanvas=target;
let stopCount=0, mode='success', pending;
const stream=()=>({getTracks:()=>[{stop:()=>stopCount++}]});
const document={getElementById:id=>elements[id],createElement:tag=>{assert.equal(tag,'canvas');return canvas()}};
const navigator={mediaDevices:{getUserMedia:async opts=>{assert.equal(opts.audio,false);if(mode==='deny')throw Error('permission');if(mode==='wait')return new Promise(r=>pending=r);return stream();}}};
const window={addEventListener:(event,fn)=>listeners[event]=fn};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/camera.js'),'utf8'),{document,navigator,window,Float32Array,Math,URL,Image:class{}});
(async()=>{
 elements.cameraSelfTest.onclick();assert.match(elements.cameraResult.textContent,/self-test: PASS/);
 await elements.cameraStart.onclick();assert.equal(elements.cameraCapture.disabled,false);
 await elements.cameraStart.onclick();assert.equal(stopCount,1);
 elements.cameraCapture.onclick();assert.match(elements.cameraResult.textContent,/Contrast/);
 elements.cameraStop.onclick();assert.equal(stopCount,2);assert.equal(elements.cameraCapture.disabled,true);
 mode='deny';await elements.cameraStart.onclick();assert.match(elements.cameraResult.textContent,/permission denied/);
 mode='wait';const start=elements.cameraStart.onclick();elements.cameraStop.onclick();pending(stream());await start;assert.equal(stopCount,3);assert.equal(elements.cameraCapture.disabled,true);
 await listeners.change({target:{files:[{type:'text/plain',size:2}]}});assert.match(elements.cameraResult.textContent,/select an image/);
 await listeners.change({target:{files:[{type:'image/png',size:13*1024*1024}]}});assert.match(elements.cameraResult.textContent,/too large/);
 mode='success';await elements.cameraStart.onclick();listeners.pagehide();assert.equal(stopCount,4);
 console.log('PASS: camera synthetic pixel contrast, restart cleanup, capture, stop, denied permission, late-stream race, wrong file, oversized file, pagehide (mock canvas/device).');
})().catch(e=>{console.error(e);process.exitCode=1});
