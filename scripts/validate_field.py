"""Read explicitly supplied local records and emit a descriptive validation report."""
import argparse,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from field_match import match
p=argparse.ArgumentParser()
p.add_argument("input",type=Path);p.add_argument("--output",type=Path)
p.add_argument("--max-distance-km",type=float,default=5);p.add_argument("--max-minutes",type=float,default=30)
a=p.parse_args()
data=json.loads(a.input.read_text(encoding="utf-8"))
if not isinstance(data.get("synthetic"),bool):p.error("Input must explicitly declare synthetic true/false")
result=match(data["observations"],data["forecasts"],a.max_distance_km,a.max_minutes,data["synthetic"])
out=json.dumps(result,indent=2,ensure_ascii=False)+"\n"
if a.output:a.output.write_text(out,encoding="utf-8")
else:print(out,end="")
