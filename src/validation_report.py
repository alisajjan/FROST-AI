"""Reproducible, offline error metrics on explicitly paired field records."""
import math
def assess(pairs):
 if not pairs:
  return {"count":0,"mae_m":None,"bias_m":None,"rmse_m":None,"status":"no_ground_truth"}
 errors=[]
 for p in pairs:
  if p.get("method")!="instrument":
   raise ValueError("Only instrument observations accepted as ground truth")
  f,o=p.get("forecast_visibility_m"),p.get("observed_visibility_m")
  if not all(isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and x>=0 for x in (f,o)):
   raise ValueError("Visibility values must be nonnegative finite numbers")
  errors.append(f-o)
 n=len(errors)
 return {"count":n,"mae_m":round(sum(abs(x) for x in errors)/n,3),
  "bias_m":round(sum(errors)/n,3),"rmse_m":round(math.sqrt(sum(x*x for x in errors)/n),3),
  "status":"descriptive_only_not_independent_validation"}
