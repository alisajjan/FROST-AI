"""Optional public forecast, not observed roadside visibility."""
import json
from urllib.parse import urlencode
from network_policy import external_open

def forecast(lat, lon, opener=external_open):
    lat=float(lat); lon=float(lon)
    if not (-90<=lat<=90 and -180<=lon<=180):
        raise ValueError("Invalid coordinates")
    q=urlencode({"latitude":lat,"longitude":lon,"hourly":"visibility,relative_humidity_2m,temperature_2m","forecast_days":1,"timezone":"auto"})
    with opener("https://api.open-meteo.com/v1/forecast?"+q, timeout=8) as response:
        data=json.load(response)
    hourly=data["hourly"]
    rows=[{"time":t,"visibility_m":v,"humidity_pct":h,"temperature_c":temp}
          for t,v,h,temp in zip(hourly["time"],hourly["visibility"],hourly["relative_humidity_2m"],hourly["temperature_2m"])]
    return {"source":"Open-Meteo model forecast","measured":False,"units":"metres","hours":rows[:12],"note":"Forecast visibility is not measured roadside visibility; not navigation advice."}
