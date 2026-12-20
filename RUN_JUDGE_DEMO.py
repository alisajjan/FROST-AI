"""Run a reproducible, offline, clearly synthetic Strands demo and verify both tools."""
import json,sys,time,argparse
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'src'))
from brief import run_brief
def fixture():
    t=int(time.time())
    samples=[{'time':t+i*775,'eta':t+i*775,'code':c,'vis':v} if v is not None else None
             for i,(v,c) in enumerate([(13000,1),(700,2),(90,45),(None,None),(5400,1)])]
    return {'checked':t,'samples':samples,'language':'en'}
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--save',action='store_true',help='Refresh the recorded synthetic SDK trace for the offline demo.')
    args=ap.parse_args()
    data=fixture()
    print('FROST AI | Synthetic trip: two visibility flags and one missing forecast',flush=True)
    try:
        result=run_brief(data)
    except ImportError:raise SystemExit('Install requirements-strands-optional.txt in this Python environment first.')
    assert result['tool_verified'] and result['sdk_tool_results']==2
    assert result['tool_calls'][0]['result']=={'covered':4,'unknown':1,'signals':2}
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if args.save:
        proof={'scenario':'Synthetic alert demonstration','input':data,'result':result}
        (root/'src/assets/replay-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False),encoding='utf8')
