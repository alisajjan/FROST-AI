"""Deterministic local multi-step orchestration with explicit evidence and no external model."""
from risk import evaluate
from copilot import explain
from evidence import report
def run_scenario(visibility_m,speed_kmh,language="hi"):
    physics=evaluate(float(visibility_m),float(speed_kmh))
    narration=explain(visibility_m,speed_kmh,language)
    return {"agent_type":"deterministic_local_workflow","steps":[
      {"name":"validate_and_calculate","result":physics},
      {"name":"explain","result":narration["text"]},
      {"name":"evidence_check","result":"Simulation only; no observed visibility"}],
      "framework":"No LLM or AWS Strands runtime used",
      "evidence_build":report()["build"],"safe_navigation_recommendation":False}
