// Optional video export. Uses the same renderer and recorded SDK output as the web app.
const {createCanvas}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const dir=path.resolve(__dirname,'../src/assets'),a=n=>require(path.join(dir,n)),R=a('replay.js');
const canvas=createCanvas(1280,720),bg=createCanvas(1280,720),draw=R.create(canvas,bg,a('region.json'),a('corridor.json'),a('recorded-weather.json'),a('replay-proof.json'),a('engine.js'));
if(process.argv[2]==='stills'){
 for(const t of [2,10,18,28,37,46,57]){draw(t);fs.writeFileSync(path.join(process.argv[3],t+'.png'),canvas.toBuffer('image/png'))}
 process.exit(0);
}
const fps=15;
const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1280x720','-framerate',String(fps),'-i','pipe:0'];
for(const [,file] of R.audio)args.push('-i',path.join(dir,'voice',file+'.mp3'));
const lines=R.audio.map(([t],i)=>'['+(i+1)+':a]adelay='+Math.round(t*1000)+':all=1[v'+i+']');
lines.push(R.audio.map((_,i)=>'[v'+i+']').join('')+'amix=inputs='+R.audio.length+':normalize=0,apad=whole_dur='+R.duration+'[a]');
args.push('-filter_complex',lines.join(';'),'-map','0:v','-map','[a]','-c:v','libx264','-threads','3','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',String(R.duration),process.argv[2]||'FROST_AI_Demo.mp4');
(async()=>{const proc=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});
for(let i=0;i<R.duration*fps;i++){draw(i/fps);if(!proc.stdin.write(Buffer.from(canvas.data())))await once(proc.stdin,'drain')}
proc.stdin.end();const [code]=await once(proc,'close');if(code)throw Error('ffmpeg failed');console.log('Video encoded.')})();
