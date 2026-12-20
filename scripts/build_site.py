"""Copy only browser assets. Static Lab uses the exact deterministic fallback."""
from pathlib import Path
import json,shutil,sys
root=Path(__file__).resolve().parents[1]
src=root/'src'
dist=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist'
dist.mkdir(exist_ok=True,parents=True)
for name in ['camera.js','offline-core.js','offline-data.json','dashboard.css','visual.js','icon.svg','icon-192.png','icon-512.png','service-worker.js','manifest.webmanifest']:
    shutil.copy2(src/name,dist/name)
shutil.copytree(src/'assets',dist/'assets',dirs_exist_ok=True)
(dist/'index.html').write_text((src/'trip.html').read_text(encoding='utf-8').replace('<body>','<body data-static="1">').replace('Run local Strands brief','Export forecast for local Strands'),encoding='utf-8')
data=json.dumps(json.loads((src/'offline-data.json').read_text(encoding='utf-8')),ensure_ascii=False).replace('<','\\u003c')
adapter="""<script>
const offlineData=DATA;
const localFetch=window.fetch.bind(window);
window.fetch=async(input,options={})=>{
 const u=new URL(typeof input==='string'?input:input.url,location.href);
 if(u.origin!==location.origin||!u.pathname.startsWith('/api/'))return localFetch(input,options);
 const res=await FrostOffline.handle(new Request(u,options),offlineData);
 return new Response(JSON.stringify(res.body),{status:res.status,headers:{'Content-Type':'application/json','X-Frost-Mode':'offline-simulation'}});
};
</script>""".replace('DATA',data,1)
tag='<script src="/offline-core.js"></script>'
lab=(src/'dashboard.html').read_text(encoding='utf-8').replace(tag,tag+adapter)
lab=lab.replace('Run AWS Strands workflow','Check local SDK availability')
lab=lab.replace('Strands agent execution','Strands · Python server required')
lab=lab.replace('<details class="live-details">','<a href="/" style="color:#7de6ff">Open real maps and forecasts in Trip companion →</a><details class="live-details" hidden style="display:none">')
(dist/'lab.html').write_text(lab,encoding='utf-8')
print('Built static Trip and Simulation Lab in',dist)
