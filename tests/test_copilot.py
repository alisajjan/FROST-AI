import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from copilot import explain
from agent_adapter import status,build_agent
class Tests(unittest.TestCase):
 def test_languages(self):
  for lang in ("hi","en","mr"):
   self.assertTrue(explain(100,60,lang)["text"])
 def test_invalid(self):
  with self.assertRaises(ValueError):explain(100,60,"xx")
 def test_no_unapproved_agent(self):
  import os
  previous=os.environ.pop("FROST_ENABLE_STRANDS",None)
  try:
   with self.assertRaises(RuntimeError):build_agent()
   self.assertFalse(status()["enabled"])
  finally:
   if previous is not None:os.environ["FROST_ENABLE_STRANDS"]=previous
