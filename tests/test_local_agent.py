import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from local_agent import run_scenario
from field_validation import validate_record,compare
class Tests(unittest.TestCase):
 def test_agent_steps(self):
  result=run_scenario(90,55,"en")
  self.assertEqual(len(result["steps"]),3)
  self.assertFalse(result["safe_navigation_recommendation"])
 def test_observation_validation(self):
  r={"timestamp":"2026-12-17T12:00+05:30","latitude":18.52,"longitude":73.85,"visibility_m":100,"method":"landmark_estimate"}
  self.assertEqual(compare([r])["instrument_count"],0)
  self.assertIsNone(compare([r])["validated_model_accuracy"])
 def test_invalid_visibility(self):
  with self.assertRaises(ValueError):validate_record({"timestamp":"2026-12-17","latitude":18,"longitude":73,"visibility_m":-1,"method":"instrument"})
