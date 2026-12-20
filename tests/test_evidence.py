import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from evidence import report
class Tests(unittest.TestCase):
 def test_honest_pending(self):
  f={x["name"]:x["status"] for x in report()["features"]}
  self.assertEqual(f["AWS Strands Agents"],"verified local SDK execution")
 def test_safety(self):
  self.assertIn("Not navigation",report()["safety"])
