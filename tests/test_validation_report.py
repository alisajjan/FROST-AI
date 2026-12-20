import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from validation_report import assess
from camera_fixtures import luminance_stats
from agent_adapter import build_agent
class Tests(unittest.TestCase):
 def test_empty(self):self.assertIsNone(assess([])["mae_m"])
 def test_known_error(self):
  x=assess([{"method":"instrument","forecast_visibility_m":120,"observed_visibility_m":100},{"method":"instrument","forecast_visibility_m":80,"observed_visibility_m":100}])
  self.assertEqual(x["mae_m"],20)
  self.assertEqual(x["bias_m"],0)
 def test_no_unverified_ground_truth(self):
  with self.assertRaises(ValueError):assess([{"method":"landmark_estimate","forecast_visibility_m":80,"observed_visibility_m":100}])
 def test_camera_flat(self):self.assertEqual(luminance_stats([128]*25,5,5)["contrast"],0)
 def test_strands_opt_in(self):
  import os
  prior=os.environ.pop("FROST_ENABLE_STRANDS",None)
  try:
   with self.assertRaises(RuntimeError):build_agent()
  finally:
   if prior is not None:os.environ["FROST_ENABLE_STRANDS"]=prior
