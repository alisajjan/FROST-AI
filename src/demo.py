"""Fully offline reproducible judge demo; explicitly illustrative."""
from risk import evaluate
from routes import compare_routes
from copilot import explain
from evidence import report
def demo():
    scenario={"visibility_m":90,"speed_kmh":55}
    risk=evaluate(scenario["visibility_m"],scenario["speed_kmh"])
    return {"scenario":scenario,"physics":risk,
            "routes":compare_routes(),
            "copilot":{lang:explain(scenario["visibility_m"],scenario["speed_kmh"],lang)["text"] for lang in ("hi","en","mr")},
            "evidence":report(),
            "mode":"offline, deterministic, fictional routes",
            "disclaimer":"Research simulation, not measured fog, field validation or navigation advice."}
