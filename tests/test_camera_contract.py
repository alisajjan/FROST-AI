import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class Tests(unittest.TestCase):
 def test_camera_local_and_permission(self):
  js=(ROOT/"src/camera.js").read_text(encoding='utf-8')
  self.assertIn("getUserMedia",js)
  self.assertIn("getImageData",js)
  self.assertNotIn("fetch(",js)
  self.assertIn("getTracks().forEach(t=>t.stop())",js)
 def test_web_route(self):
  src=(ROOT/"src/app.py").read_text(encoding='utf-8')
  self.assertIn("'/camera.js'",src)
  self.assertIn('id="fogFile"',(ROOT/"src/dashboard.html").read_text(encoding='utf-8'))
