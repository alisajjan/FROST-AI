importScripts('/offline-core.js');
const CACHE='frost-shell-v3.0.0-r1';
const SHELL=['/','/assets/replay.js','/assets/player.js','/assets/replay-proof.json','/assets/recorded-weather.json','/manifest.webmanifest','/camera.js','/icon.svg','/offline-core.js','/offline-data.json','/icon-192.png','/icon-512.png','/dashboard.css','/visual.js',"/lab.html", "/assets/corridor.json", "/assets/engine.js", "/assets/leaflet-LICENSE.txt", "/assets/leaflet.css", "/assets/leaflet.js", "/assets/phrases.json", "/assets/region.js", "/assets/region.json", "/assets/trip.css", "/assets/trip.js", "/assets/voice/en-fog.mp3", "/assets/voice/en-gps.mp3", "/assets/voice/en-lost.mp3", "/assets/voice/en-low.mp3", "/assets/voice/en-start.mp3", "/assets/voice/en-test.mp3", "/assets/voice/hi-fog.mp3", "/assets/voice/hi-gps.mp3", "/assets/voice/hi-lost.mp3", "/assets/voice/hi-low.mp3", "/assets/voice/hi-start.mp3", "/assets/voice/hi-test.mp3", "/assets/voice/mr-fog.mp3", "/assets/voice/mr-gps.mp3", "/assets/voice/mr-lost.mp3", "/assets/voice/mr-low.mp3", "/assets/voice/mr-start.mp3", "/assets/voice/mr-test.mp3"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('frost-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin)return;
 if(u.pathname.startsWith('/api/')){
  const request=e.request.clone();
  e.respondWith(fetch(e.request).catch(async()=>{
   const cached=await caches.match('/offline-data.json');
   if(!cached)return new Response(JSON.stringify({error:'Offline data not cached yet. Start the local server once.'}),{status:503,headers:{'Content-Type':'application/json'}});
   const {status,body}=await self.FrostOffline.handle(request,await cached.json());
   return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','X-Frost-Mode':'offline-simulation'}});
  }));return;
 }
 if(e.request.method!=='GET'||!SHELL.includes(u.pathname))return;
 e.respondWith(fetch(e.request).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||new Response('Offline shell unavailable',{status:503})));
});
