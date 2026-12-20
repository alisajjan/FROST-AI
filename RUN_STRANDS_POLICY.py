"""Real local SDK proof runner; no external inference or network required."""
import argparse,json,os,sys
from pathlib import Path
os.environ["OTEL_SDK_DISABLED"]="true"
sys.path.insert(0,str(Path(__file__).resolve().parent/"src"))
from strands_local import run_strands_scenario
if __name__=="__main__":
 p=argparse.ArgumentParser()
 p.add_argument("--visibility",type=float,default=90)
 p.add_argument("--speed",type=float,default=55)
 p.add_argument("--lang",choices=["en","hi","mr"],default="hi")
 a=p.parse_args()
 try:
  print(json.dumps(run_strands_scenario(a.visibility,a.speed,a.lang),indent=2,ensure_ascii=False))
 except ImportError:
  raise SystemExit("Install optional Strands SDK first. No cloud fallback.")
