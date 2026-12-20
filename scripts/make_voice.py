"""Optional build helper. eSpeak NG via espeakng-loader 0.2.4 and ffmpeg.
Only the generated MP3 audio is bundled with the application.
"""
import ctypes as C, json, pathlib, subprocess, espeakng_loader as load
assets=pathlib.Path(__file__).resolve().parents[1]/'src/assets'
lib=load.load_library()
rate=lib.espeak_Initialize(2,0,str(pathlib.Path(load.get_data_path()).parent).encode(),0)
assert rate>0
parts=[]
@C.CFUNCTYPE(C.c_int,C.POINTER(C.c_short),C.c_int,C.c_void_p)
def on_audio(wave,n,events):
    if wave and n: parts.append(C.string_at(wave,n*2))
    return 0
lib.espeak_SetSynthCallback(on_audio)
for lang,texts in json.loads((assets/'phrases.json').read_text(encoding='utf-8')).items():
    assert lib.espeak_SetVoiceByName(lang.encode())==0,lang
    lib.espeak_SetParameter(1,145,0)
    for name,txt in texts.items():
        parts.clear()
        raw=txt.encode()
        assert lib.espeak_Synth(raw,len(raw)+1,0,1,0,1|0x1000,None,None)==0
        lib.espeak_Synchronize()
        buf=b''.join(parts)
        assert len(buf)>rate
        subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-b:a','48k','-y',str(assets/'voice'/f'{lang}-{name}.mp3')],input=buf,check=True)
        print(lang,name,round(len(buf)/2/rate,2))
