"""Route-sampled model forecast exposure. Not real-time road measurements or safe routing."""
import math
from weather import forecast
def sample_route(route, forecast_fn=forecast, sample_count=3):
    if not isinstance(sample_count,int) or not 2<=sample_count<=10: raise ValueError("sample_count must be 2..10")
    points=route.get("geometry_latlon",[])
    if not points: raise ValueError("Missing route geometry")
    indices=sorted(set(round(i*(len(points)-1)/(sample_count-1)) for i in range(sample_count)))
    samples=[]
    for i in indices:
        lat,lon=points[i]
        result=forecast_fn(lat,lon)
        hours=result.get("hours",[])
        if not hours: continue
        value=hours[0].get("visibility_m")
        if value is None or not isinstance(value,(int,float)) or not math.isfinite(value) or value<0:continue
        samples.append({"lat":lat,"lon":lon,"forecast_visibility_m":value,"forecast_time":hours[0].get("time")})
    if not samples:raise ValueError("No valid visibility forecast")
    return {"route_id":route["id"],"samples":samples,"minimum_sampled_visibility_m":min(x["forecast_visibility_m"] for x in samples),
      "coverage_points":len(samples),"visibility_source":"Open-Meteo forecast model","observed":False,
      "note":"Sparse sampled model forecast; does not capture road-level fog, route-wide risk, or safety."}
def compare_exposure(routes, forecast_fn=forecast):
    return {"routes":[sample_route(r,forecast_fn) for r in routes],
      "ranking_is_safe_route_advice":False,"note":"Experimental forecast exposure comparison, not navigation or safety guidance."}
