import sys,unittest,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from real_routes import fetch_routes
class Response:
 def __enter__(self):return self
 def __exit__(self,*a):pass
 def read(self):return json.dumps({"code":"Ok","routes":[{"distance":1500,"duration":120,"geometry":{"coordinates":[[73.8,18.5],[73.9,18.6]]}}]}).encode()
class Tests(unittest.TestCase):
 def test_real_network_contract(self):
  x=fetch_routes(18.5,73.8,18.6,73.9,opener=lambda url,timeout:Response())
  self.assertEqual(x["routes"][0]["distance_km"],1.5)
  self.assertEqual(x["routes"][0]["geometry_latlon"][0],[18.5,73.8])
  self.assertFalse(x["fog_aware"])
 def test_invalid(self):
  with self.assertRaises(ValueError):fetch_routes(99,73,18,73)
 def test_same_points(self):
  with self.assertRaises(ValueError):fetch_routes(18,73,18,73)
