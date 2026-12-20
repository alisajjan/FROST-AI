import sys,unittest,json,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/"src"))
from field_match import match
class FieldMatch(unittest.TestCase):
 def setUp(self):
  self.d=json.loads((ROOT/"data/synthetic_match_fixture.json").read_text(encoding='utf-8'))
 def run_match(self):
  return match(self.d["observations"],self.d["forecasts"],synthetic=True)
 def test_known_metrics(self):
  r=self.run_match();self.assertEqual(r["matched"],2);self.assertEqual(r["metrics"]["mae_m"],25);self.assertEqual(r["metrics"]["bias_m"],-5);self.assertFalse(r["field_validation_completed"])
 def test_future_issued_excluded(self):
  self.d["forecasts"][0]["issue_time"]="2026-01-01T06:01:00Z";self.assertEqual(self.run_match()["matched"],1)
 def test_distance_excluded(self):
  self.d["forecasts"][0]["latitude"]=0;self.assertEqual(self.run_match()["matched"],1)
 def test_estimate_excluded(self):
  self.d["observations"][0]["method"]="landmark_estimate";self.assertEqual(self.run_match()["exclusions"]["not_instrument"],1)
 def test_quality_excluded(self):
  self.d["observations"][0]["quality"]="unknown";self.assertEqual(self.run_match()["exclusions"]["observation_quality_not_pass"],1)
 def test_timezone_required(self):
  self.d["observations"][0]["timestamp"]="2026-01-01T06:00:00";self.assertRaises(ValueError,self.run_match)
 def test_duplicate(self):
  self.d["observations"].append(copy.deepcopy(self.d["observations"][0]));self.assertRaises(ValueError,self.run_match)
 def test_no_data(self):
  r=match([],[]);self.assertEqual(r["status"],"no_ground_truth");self.assertIsNone(r["metrics"]["mae_m"])
