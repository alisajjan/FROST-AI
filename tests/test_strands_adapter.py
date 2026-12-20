import sys,os,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from agent_adapter import fog_scenario,local_model_health,build_agent
class Tests(unittest.TestCase):
 def test_physics_tool(self):
  self.assertGreater(fog_scenario(90,55)["stopping_distance_m"],0)
 def test_ollama_health_injected(self):
  self.assertEqual(local_model_health(lambda:{"models":[{"name":"llama3.2:latest"}]})["models"],["llama3.2:latest"])
 def test_ollama_health_error(self):
  def fail():raise OSError("offline")
  self.assertFalse(local_model_health(fail)["reachable"])
 def test_agent_wiring_with_fake_framework(self):
  prior=os.environ.get("FROST_ENABLE_STRANDS");os.environ["FROST_ENABLE_STRANDS"]="1"
  try:
   class FakeModel:
    def __init__(self,**kwargs):self.kwargs=kwargs
   class FakeAgent:
    def __init__(self,**kwargs):self.kwargs=kwargs
   agent=build_agent(FakeAgent,lambda f:f,FakeModel)
   self.assertEqual(agent.kwargs["tools"][0](90,55)["scenario_label"],"Lower")
   self.assertEqual(agent.kwargs["model"].kwargs["host"],"http://127.0.0.1:11434")
  finally:
   if prior is None:os.environ.pop("FROST_ENABLE_STRANDS",None)
   else:os.environ["FROST_ENABLE_STRANDS"]=prior
