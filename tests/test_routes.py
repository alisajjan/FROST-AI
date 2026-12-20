import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from routes import compare_routes
class RouteTests(unittest.TestCase):
 def test_routes(self):
  data=compare_routes()
  self.assertEqual(len(data["routes"]),3)
  self.assertTrue(data["synthetic"])
  self.assertIn("Not real GPS",data["note"])
 def test_duration(self):
  r=compare_routes([{"id":"x","name":"Test","distance_km":10,"speed_kmh":60,"visibility_m":200}])["routes"][0]
  self.assertEqual(r["duration_min"],10)
 def test_invalid_distance(self):
  with self.assertRaises(ValueError):
   compare_routes([{"distance_km":0,"speed_kmh":50,"visibility_m":100}])
