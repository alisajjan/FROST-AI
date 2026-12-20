/* Client-only visual cues: no uploads, no claims of metric visibility. */
(()=>{
const $=id=>document.getElementById(id);
const video=$('fogVideo'),canvas=$('fogCanvas'),out=$('cameraResult');
const ctx=canvas.getContext('2d',{willReadFrequently:true});
let stream=null, generation=0;
function analyze(source){
 try{
  const w=320,h=180;canvas.width=w;canvas.height=h;ctx.drawImage(source,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  let count=0,sum=0,sq=0,edge=0,edgeCount=0;
  const gray=new Float32Array(w*h);
  for(let i=0,j=0;i<pixels.length;i+=4,j++){
   const a=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
   gray[j]=a;sum+=a;sq+=a*a;count++;
  }
  const mean=sum/count,contrast=Math.sqrt(Math.max(0,sq/count-mean*mean));
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;
   const g=Math.abs(gray[i+1]-gray[i-1])+Math.abs(gray[i+w]-gray[i-w]);
   if(g>45)edge++;edgeCount++;
  }
  const density=edge/edgeCount;
  const label=contrast<24&&density<.06?'Low-detail / low-contrast scene':contrast>50&&density>.12?'High-detail scene':'Mixed visual detail';
  out.textContent=`${label}. Contrast ${contrast.toFixed(1)} / 255; edge density ${(density*100).toFixed(1)}%. These are uncalibrated image cues, NOT fog probability or visibility distance.`;
  return {contrast,edgeDensity:density,label};
 }catch(e){out.textContent='Image processing failed: '+e.message;return null}
}
$('fogFile').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!file.type.startsWith('image/')){out.textContent='Please select an image';return}
 if(file.size>12*1024*1024){out.textContent='Image too large (12 MB maximum)';return}
 let url=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  analyze(img);
 }catch(e){out.textContent='Unable to decode image'}finally{URL.revokeObjectURL(url)}
});
$('cameraStart').onclick=async()=>{
 if(!navigator.mediaDevices?.getUserMedia){out.textContent='Camera unavailable; use photo upload.';return}
 try{
  stop();const request=++generation;
  const newStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(request!==generation){newStream.getTracks().forEach(t=>t.stop());return}stream=newStream;
  video.srcObject=stream;video.style.display='block';$('cameraCapture').disabled=false;
  out.textContent='Camera active locally. Capture a frame to analyze.';
 }catch(e){out.textContent='Camera permission denied or device unavailable.'}
};
$('cameraCapture').onclick=()=>{if(stream&&video.readyState>=2)analyze(video);else out.textContent='Camera not ready yet.'};
function stop(){generation++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;video.style.display='none';$('cameraCapture').disabled=true}
$('cameraSelfTest').onclick=()=>{
 const fixture=document.createElement('canvas');fixture.width=320;fixture.height=180;
 const c=fixture.getContext('2d');c.fillStyle='#808080';c.fillRect(0,0,320,180);
 const flat=analyze(fixture);
 for(let x=0;x<320;x+=4){c.fillStyle=(x%8===0?'#101010':'#f0f0f0');c.fillRect(x,0,4,180)}
 const stripes=analyze(fixture);
 if(!flat||!stripes){out.textContent='Synthetic self-test could not complete.';return}
 const ok=flat.contrast<.1&&flat.edgeDensity===0&&stripes.contrast>50&&stripes.edgeDensity>.12;
 out.textContent=`Synthetic camera self-test: ${ok?'PASS':'FAIL'} — flat contrast ${flat.contrast.toFixed(1)}, striped contrast ${stripes.contrast.toFixed(1)}; NOT field fog validation.`;
};
$('cameraStop').onclick=stop;window.addEventListener('pagehide',stop);
})();