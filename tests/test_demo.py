import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from demo import demo
class Tests(unittest.TestCase):
 def test_reproducible(self):
  self.assertEqual(demo(),demo())
 def test_complete_demo_contract(self):
  d=demo()
  self.assertEqual(set(d["copilot"]),{"hi","en","mr"})
  self.assertEqual(len(d["routes"]["routes"]),3)
  self.assertIn("not measured",d["disclaimer"])
