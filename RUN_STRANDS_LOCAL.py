"""Explicit opt-in to actual local Strands/Ollama runtime; no cloud fallback."""
import sys,os,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/"src"))
from agent_adapter import status,verify_runtime
if __name__=="__main__":
    if os.environ.get("FROST_ENABLE_STRANDS")!="1":
        raise SystemExit("Set FROST_ENABLE_STRANDS=1 explicitly to allow local model inference.")
    if not status()["installed"]:
        raise SystemExit("Strands SDK not installed. No runtime test performed.")
    try:
        proof=verify_runtime()
        print(json.dumps(proof,ensure_ascii=False,indent=2))
        if not proof["tool_verified"]:raise SystemExit("Model responded but tool call was not verified.")
    except (RuntimeError,ValueError,ImportError) as e:
        raise SystemExit(f"Runtime blocked: {e}")
