import sys,unittest,io,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from weather import forecast
class Fake:
 def __enter__(self):return self
 def __exit__(self,*a):pass
 def read(self):return b""
def fake(url,timeout):
 class R(Fake):
  pass
 r=R()
 r.read=lambda:json.dumps({"hourly":{"time":["2026-12-17T13:00"],"visibility":[300],"relative_humidity_2m":[91],"temperature_2m":[15]}}).encode()
 return r
class WeatherTests(unittest.TestCase):
 def test_forecast(self):
  d=forecast(18.52,73.85,opener=fake)
  self.assertFalse(d["measured"])
  self.assertEqual(d["hours"][0]["visibility_m"],300)
 def test_coordinates(self):
  with self.assertRaises(ValueError):forecast(100,0,opener=fake)
