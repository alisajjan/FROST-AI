"""Offline, auditable observation/forecast pairing. No weather or network API."""
from datetime import datetime, timezone
import math
from validation_report import assess

def timestamp(value):
    if not isinstance(value,str): raise ValueError("Timestamp must be ISO 8601 with offset")
    t=datetime.fromisoformat(value.replace("Z","+00:00"))
    if t.tzinfo is None: raise ValueError("Timestamp requires timezone offset")
    return t.astimezone(timezone.utc)

def numeric(v,low,high):
    if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not low<=v<=high:
        raise ValueError("Invalid numeric field")
    return v

def common(r):
    if not isinstance(r,dict):raise ValueError("Expected object")
    for k in ("id","source"):
        if not isinstance(r.get(k),str) or not r[k].strip():raise ValueError("Missing "+k)
    return (numeric(r.get("latitude"),-90,90),numeric(r.get("longitude"),-180,180))

def distance(a,b):
    lat1,lon1,lat2,lon2=map(math.radians,(*a,*b))
    x=math.sin((lat2-lat1)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin((lon2-lon1)/2)**2
    return 6371*2*math.asin(math.sqrt(min(1,max(0,x))))

def match(observations,forecasts,max_distance_km=5,max_minutes=30,synthetic=False):
    numeric(max_distance_km,0,100);numeric(max_minutes,0,120)
    if not isinstance(observations,list) or not isinstance(forecasts,list):raise ValueError("Expected arrays")
    if len(observations)>10000 or len(forecasts)>10000:raise ValueError("Batch limit 10,000 records")
    seen=set(); available=[]; rejected_forecasts=0
    for f in forecasts:
        coords=common(f)
        if f["id"] in seen:raise ValueError("Duplicate forecast ID")
        seen.add(f["id"])
        issue,valid=timestamp(f.get("issue_time")),timestamp(f.get("valid_time"))
        if issue>valid:rejected_forecasts+=1;continue
        value=numeric(f.get("visibility_m"),0,100000)
        available.append((f,coords,issue,valid,value))
    pairs=[];excluded={}; seen=set()
    for o in observations:
        coords=common(o)
        if o["id"] in seen:raise ValueError("Duplicate observation ID")
        seen.add(o["id"])
        observed=timestamp(o.get("timestamp"));value=numeric(o.get("visibility_m"),0,100000)
        reason=None
        if o.get("method")!="instrument":reason="not_instrument"
        elif o.get("quality")!="pass":reason="observation_quality_not_pass"
        candidates=[]
        if not reason:
            for f,fc,issue,valid,fvalue in available:
                if issue>observed:continue
                dt=abs((valid-observed).total_seconds())/60
                if dt>max_minutes:continue
                km=distance(coords,fc)
                if km>max_distance_km:continue
                candidates.append((dt,km,-issue.timestamp(),f["id"],f,fvalue))
            if not candidates:reason="no_prior_time_location_match"
        if reason:
            excluded[reason]=excluded.get(reason,0)+1;continue
        dt,km,_,_,f,fvalue=min(candidates)
        pairs.append({"observation_id":o["id"],"forecast_id":f["id"],"observation_source":o["source"],"forecast_source":f["source"],
         "observed_visibility_m":value,"forecast_visibility_m":fvalue,"method":"instrument","time_delta_minutes":round(dt,3),"distance_km":round(km,3),
         "observed_at":o["timestamp"],"forecast_issued_at":f["issue_time"],"forecast_valid_at":f["valid_time"]})
    metrics=assess(pairs)
    return {"status":"synthetic_pipeline_test_only" if synthetic else ("external_records_descriptive_only_unverified_provenance" if pairs else "no_ground_truth"),
     "synthetic":bool(synthetic),"field_validation_completed":False,"observations":len(observations),"forecasts":len(forecasts),"rejected_forecasts":rejected_forecasts,
     "matched":len(pairs),"coverage":round(len(pairs)/len(observations),4) if observations else None,"exclusions":excluded,"match_limits":{"distance_km":max_distance_km,"minutes":max_minutes},
     "metrics":metrics,"pairs":pairs,"note":"Descriptive paired errors only. Source provenance and independence must be verified; these metrics cannot establish road safety."}
