import sys,os,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from agent_adapter import verify_runtime,local_model_name
class RuntimeGuard(unittest.TestCase):
 def test_no_opt_in(self):
  with patch.dict(os.environ,{"FROST_ENABLE_STRANDS":"0"}),patch("agent_adapter.local_model_health") as health:
   with self.assertRaises(RuntimeError):verify_runtime()
   health.assert_not_called()
 def test_disallow_cloud_model(self):
  with patch.dict(os.environ,{"FROST_LOCAL_MODEL":"remote-cloud"}):
   with self.assertRaises(ValueError):local_model_name()
 def test_missing_model(self):
  with patch.dict(os.environ,{"FROST_ENABLE_STRANDS":"1","FROST_LOCAL_MODEL":"llama3.2"}),patch("agent_adapter.local_model_health",return_value={"reachable":True,"models":["other"]}),patch("agent_adapter.build_agent") as build:
   with self.assertRaises(RuntimeError):verify_runtime()
   build.assert_not_called()
 def test_runtime_trace_contract_with_double(self):
  def build(tool_fn):
   def agent(prompt):
    tool_fn(90,55);return "synthetic test double output"
   return agent
  with patch.dict(os.environ,{"FROST_ENABLE_STRANDS":"1","FROST_LOCAL_MODEL":"llama3.2"}),patch("agent_adapter.local_model_health",return_value={"reachable":True,"models":["llama3.2:latest"]}),patch("agent_adapter.build_agent",side_effect=build):
   proof=verify_runtime()
   self.assertTrue(proof["tool_verified"]);self.assertEqual(len(proof["tool_calls"]),1)
