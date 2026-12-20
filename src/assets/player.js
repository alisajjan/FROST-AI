// No live GPS, weather or SDK call. Only saved assets, loaded on demand.
(()=>{
'use strict';
const $=id=>document.getElementById(id), R=FrostReplay, modal=$('replayDialog');
const play=$('play'), seek=$('seek'), sound=new Audio();
let draw,raf,playing=false,offset=0,origin=0,cue=0,loading=false;
function status(msg){$('replayStatus').textContent=msg}
function paint(t){
 offset=Math.min(R.duration,t);draw(offset);seek.value=offset;
 $('elapsed').textContent=Math.floor(offset)+' / '+R.duration+' s';
}
function stop(){
 playing=false;cancelAnimationFrame(raf);sound.pause();
 play.textContent=offset>=R.duration?'Replay':'Play';
}
function speak(i){
 sound.src='/assets/voice/'+R.audio[i][1]+'.mp3';
 sound.play().catch(e=>{if(e.name!=='AbortError')status('Audio unavailable. Follow the English captions.')});
}
function frame(now){
 if(!playing)return;
 paint(Math.max(0,(now-origin)/1000));
 while(cue<R.audio.length && R.audio[cue][0]<=offset){
  if(offset-R.audio[cue][0]<.6)speak(cue);
  cue++;
 }
 if(offset>=R.duration)stop();else raf=requestAnimationFrame(frame);
}
function start(){
 if(!draw||!modal.open)return;
 if(offset>=R.duration)paint(0);
 playing=true;play.textContent='Pause';origin=performance.now()-offset*1000;
 cue=R.audio.findIndex(([sec])=>sec>=offset);
 if(cue<0)cue=R.audio.length;
 if(offset===0){speak(0);cue=1}
 else if(sound.src&&sound.paused&&!sound.ended&&sound.currentTime>0)sound.play().catch(()=>{});
 raf=requestAnimationFrame(frame);
}
play.onclick=()=>playing?stop():start();
seek.oninput=()=>{
 const running=playing;stop();sound.removeAttribute('src');sound.load();
 paint(Number(seek.value));if(running&&offset<R.duration)start();
};
$('openReplay').onclick=async()=>{
 if(document.body.classList.contains('running'))return;
 window.dispatchEvent(new Event('replayopen'));modal.showModal();
 if(loading)return;
 loading=true;
 try{
  if(!draw){
   const data=await Promise.all(['region','corridor','recorded-weather','replay-proof'].map(async name=>{
    const res=await fetch('/assets/'+name+'.json');if(!res.ok)throw Error();return res.json();
   }));
   const buffer=document.createElement('canvas');buffer.width=1280;buffer.height=720;
   draw=R.create($('replayCanvas'),buffer,...data,FrostTrip);
  }
  paint(0);play.disabled=seek.disabled=false;
  status('Includes sound in English, Marathi and Hindi. Rotate your phone for a larger view.');
  if(!document.hidden)start();
 }catch{status('Demo unavailable. Reconnect and reopen the demo.')}
 finally{loading=false}
};
$('closeReplay').onclick=()=>modal.close();
modal.addEventListener('close',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
})();
