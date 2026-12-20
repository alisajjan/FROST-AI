"""Real optional SDK execution; skipped explicitly if SDK is not installed."""
import sys,unittest,importlib.util,os
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from strands_local import run_strands_scenario
from risk import evaluate
from copilot import explain
@unittest.skipUnless(importlib.util.find_spec("strands"),"Optional Strands SDK not installed")
class RealStrands(unittest.TestCase):
 def test_actual_sdk_no_network(self):
  # Fail if the SDK or selected model attempts any IP socket connection or DNS.
  import socket
  original_connect=socket.socket.connect
  def guard(sock,addr):
   if sock.family in (socket.AF_INET,socket.AF_INET6):raise AssertionError("Network attempted")
   return original_connect(sock,addr)
  with patch.object(socket.socket,"connect",guard),patch("socket.getaddrinfo",side_effect=AssertionError("DNS attempted")):
   for i,(v,s,l) in enumerate([(90,55,"hi"),(20,45,"en"),(180,40,"mr")]):
    with self.subTest(language=l):
     d=run_strands_scenario(v,s,l)
     self.assertEqual(d["sdk_version"],"1.70.0")
     self.assertEqual(d["sdk_tool_results"],2)
     self.assertEqual(d["tool_calls"][0]["result"],evaluate(v,s))
     self.assertEqual(d["response"],explain(v,s,l)["text"])
     self.assertTrue(d["tool_verified"])
     self.assertFalse(d["llm_inference_performed"])
 def test_invalid_inputs(self):
  for v,s,l in [(0,50,"en"),(10,201,"en"),(50,55,"es"),(float("nan"),50,"en"),(True,50,"en")]:
   with self.assertRaises(ValueError):run_strands_scenario(v,s,l)
