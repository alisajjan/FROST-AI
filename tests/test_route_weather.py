import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from route_weather import sample_route,compare_exposure
def fake(lat,lon):
 return {"hours":[{"time":"2026-12-17T13:00","visibility_m":int(lat*10)}]}
class Tests(unittest.TestCase):
 def test_sampled_minimum(self):
  r={"id":1,"geometry_latlon":[[10,20],[12,21],[15,22],[17,23],[20,24]]}
  x=sample_route(r,fake)
  self.assertEqual(x["minimum_sampled_visibility_m"],100)
  self.assertEqual(x["coverage_points"],3)
  self.assertFalse(x["observed"])
 def test_missing_geometry(self):
  with self.assertRaises(ValueError):sample_route({"id":1},fake)
 def test_no_safety_ranking(self):
  x=compare_exposure([{"id":1,"geometry_latlon":[[10,20],[20,30]]}],fake)
  self.assertFalse(x["ranking_is_safe_route_advice"])
