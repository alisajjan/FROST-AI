"""Generate offline fixtures from the canonical Python source; no network."""
import json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"src"))
from copilot import MESSAGES
from routes import ROUTES
from evidence import report
(root/"src/offline-data.json").write_text(json.dumps({"messages":MESSAGES,"routes":ROUTES,"evidence":report()},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
