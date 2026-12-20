"""Read a fresh, coordinate-free snapshot exported from the hosted Trip screen."""
import argparse,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'src'))
from brief import run_brief
p=argparse.ArgumentParser()
p.add_argument('snapshot',type=Path)
args=p.parse_args()
try:
    if args.snapshot.stat().st_size>4096:raise ValueError('Unexpected snapshot size.')
    print(json.dumps(run_brief(json.loads(args.snapshot.read_text(encoding='utf-8'))),ensure_ascii=False,indent=2))
except (OSError,ValueError,ImportError) as e:raise SystemExit(str(e))
