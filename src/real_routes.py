"""Optional OpenStreetMap-based OSRM route geometry; not fog-safe navigation."""
import json, math
from network_policy import external_open
from urllib.parse import urlencode
def _coord(v,lo,hi):
 x=float(v)
 if not math.isfinite(x) or not lo<=x<=hi:raise ValueError("Invalid coordinate")
 return x
def fetch_routes(start_lat,start_lon,end_lat,end_lon,opener=external_open):
 a=_coord(start_lat,-90,90);b=_coord(start_lon,-180,180)
 c=_coord(end_lat,-90,90);e=_coord(end_lon,-180,180)
 if abs(a-c)+abs(b-e)<0.00001:raise ValueError("Start and end must differ")
 url=f"https://router.project-osrm.org/route/v1/driving/{b},{a};{e},{c}?"+urlencode({"alternatives":"true","overview":"simplified","geometries":"geojson"})
 with opener(url,timeout=12) as resp: data=json.load(resp)
 if data.get("code")!="Ok" or not data.get("routes"):raise ValueError("No route returned")
 routes=[]
 for i,r in enumerate(data["routes"][:3]):
  coords=r.get("geometry",{}).get("coordinates",[])
  routes.append({"id":i+1,"distance_km":round(r["distance"]/1000,2),"duration_min":round(r["duration"]/60,1),
    "geometry_latlon":[[lat,lon] for lon,lat in coords],"fog_exposure":"unknown"})
 return {"routes":routes,"source":"OSRM public demo server / OpenStreetMap road network",
 "live_routing":True,"fog_aware":False,"note":"Actual road-network geometry, NOT fog-aware or safety-validated. Do not use for navigation."}
