"""Offline field observation schema and comparison. Never treats estimates as ground truth."""
import math
def validate_record(record):
    required=("timestamp","latitude","longitude","visibility_m","method")
    if any(k not in record for k in required):
        raise ValueError("Missing observation field")
    lat,lon,vis=(record[k] for k in ("latitude","longitude","visibility_m"))
    if not all(isinstance(x,(int,float)) and math.isfinite(x) for x in (lat,lon,vis)):
        raise ValueError("Coordinates and visibility must be finite numbers")
    if not (-90<=lat<=90 and -180<=lon<=180 and 1<=vis<=100000):
        raise ValueError("Observation outside supported range")
    if record["method"] not in ("instrument","landmark_estimate","other"):
        raise ValueError("Unknown observation method")
    if not isinstance(record["timestamp"],str) or len(record["timestamp"])<10:
        raise ValueError("Timestamp required")
    return {k:record[k] for k in required}
def compare(records):
    validated=[validate_record(x) for x in records]
    return {"count":len(validated),"instrument_count":sum(x["method"]=="instrument" for x in validated),
      "validated_model_accuracy":None,"status":"No forecast/observation matching or model accuracy calculation performed",
      "note":"Landmark estimates are not instrument ground truth; never infer safety from these records."}
