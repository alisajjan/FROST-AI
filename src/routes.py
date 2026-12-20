"""Deterministic, explicitly fictional route comparison for offline demo."""
ROUTES = [
 {"id":"A","name":"Valley Road","distance_km":12.4,"speed_kmh":45,"visibility_m":80},
 {"id":"B","name":"Ridge Road","distance_km":16.2,"speed_kmh":40,"visibility_m":220},
 {"id":"C","name":"Town Bypass","distance_km":14.1,"speed_kmh":35,"visibility_m":140},
]
def compare_routes(routes=None):
 from risk import evaluate
 result=[]
 for r in (routes if routes is not None else ROUTES):
  if r["speed_kmh"]<=0: raise ValueError("route speed must be positive")
  if r["distance_km"]<=0: raise ValueError("distance must be positive")
  e=evaluate(r["visibility_m"],r["speed_kmh"])
  result.append({**r,"duration_min":round(r["distance_km"]/r["speed_kmh"]*60,1),
    "stopping_distance_m":e["stopping_distance_m"],"scenario_label":e["scenario_label"],
    "visibility_margin_m":e["visibility_margin_m"]})
 return {"routes":result,"synthetic":True,"route_source":"Fictional illustrative scenarios",
         "note":"Not real GPS routes, forecasts, safe-route recommendations, or navigation advice."}
