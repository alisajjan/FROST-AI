import importlib.util
import sys, unittest, json, threading, os
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError
from unittest.mock import patch
from http.server import ThreadingHTTPServer
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"src"))
from app import Handler
from weather import forecast
from real_routes import fetch_routes
from route_weather import sample_route
from routes import compare_routes
from agent_adapter import local_model_health
class ReleaseHTTP(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        cls.base=f"http://127.0.0.1:{cls.server.server_port}"
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True)
        cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown(); cls.server.server_close(); cls.thread.join()
    def get(self,path,code=200,body=None):
        req=Request(self.base+path,data=body,headers={"Content-Type":"application/json"} if body else {})
        try:
            resp=urlopen(req,timeout=15)
        except HTTPError as exc:
            resp=exc
        with resp:
            self.assertEqual(resp.status,code)
            self.assertEqual(resp.headers["X-Content-Type-Options"],"nosniff")
            return resp.read()
    def test_shell(self):
        page=self.get("/").decode()
        self.assertIn("FROST AI v3.0.0",page)
        self.assertIn('id="map"',page)
        for asset in ('/assets/engine.js','/assets/trip.js','/assets/region.json','/assets/leaflet.js','/assets/voice/hi-test.mp3'):
            self.assertTrue(self.get(asset))
        page=self.get('/lab.html').decode()
        self.assertIn('<script src="/camera.js"></script><script>',page)
        for asset in ("/camera.js","/manifest.webmanifest","/service-worker.js","/icon.svg","/offline-core.js","/offline-data.json","/icon-192.png","/icon-512.png"):
            self.assertTrue(self.get(asset))
    def test_offline_endpoints(self):
        for path in ("/api/demo","/api/routes","/api/evidence","/api/agent-status","/api/copilot?visibility=90&speed=55&lang=mr","/api/local-agent?visibility=90&speed=55&lang=en"):
            self.assertIsInstance(json.loads(self.get(path)),dict)
    def test_network_gate(self):
        with patch.dict(os.environ,{"FROST_ALLOW_EXTERNAL_APIS":"0"}), patch("app.forecast") as f, patch("app.fetch_routes") as r:
            for path in ("/api/forecast?lat=18&lon=73","/api/road-routes","/api/route-weather"):
                self.assertIn("disabled",json.loads(self.get(path,403))["error"])
            f.assert_not_called(); r.assert_not_called()
    def test_direct_provider_gate(self):
        with patch.dict(os.environ,{"FROST_ALLOW_EXTERNAL_APIS":"0","FROST_ENABLE_STRANDS":"0"}):
            with self.assertRaises(PermissionError): forecast(18,73)
            with self.assertRaises(PermissionError): fetch_routes(18,73,19,74)
            self.assertFalse(local_model_health()["reachable"])
    def test_valid_and_bad_posts(self):
        self.assertGreater(json.loads(self.get("/api/evaluate",body=b'{"visibility_m":90,"speed_kmh":55}'))["stopping_distance_m"],0)
        for body in (b'null',b'[]',b'{}',b'{"visibility_m":true,"speed_kmh":55}',b'{"visibility_m":"nan","speed_kmh":55}',b'{bad'):
            self.get("/api/evaluate",400,body)
    def test_invalid_inputs(self):
        self.get("/api/copilot?visibility=90&speed=55&lang=xx",400)
        self.get("/api/local-agent?visibility=-1&speed=55",400)
        self.get("/unknown",404)
        with self.assertRaises(ValueError): sample_route({"id":1,"geometry_latlon":[[10,20]]},sample_count=1)
        with self.assertRaises(ValueError): compare_routes([{"distance_km":1,"speed_kmh":0}])
    def test_trip_brief_malformed(self):
        for body in (b'null', b'bad', b'[]', b'{"checked": 1}', b'1'*4100):
            self.assertIn('error', json.loads(self.get('/api/trip-brief',400,body)))

    def test_trip_brief_without_sdk(self):
        with patch('app.run_brief',side_effect=ImportError):
            result=json.loads(self.get('/api/trip-brief',503,b'{}'))
            self.assertIn('optional Strands',result['error'])

    @unittest.skipUnless(importlib.util.find_spec('strands'), 'Install Strands to run HTTP integration')
    def test_real_sdk_trip_brief(self):
        import time
        now=int(time.time())
        rows=[dict(vis=v,code=c,time=now,eta=now) for v,c in [(12000,2),(700,1),(1500,45),(9000,0)]]+[None]
        payload={'checked':now,'language':'mr','samples':rows}
        data=json.loads(self.get('/api/trip-brief',body=json.dumps(payload).encode()))
        self.assertTrue(data['tool_verified'])
        self.assertEqual(data['sdk_tool_results'],2)
        self.assertEqual(data['tool_calls'][0]['result'],{'signals':2,'covered':4,'unknown':1})
        self.assertIn('धुके',data['response'])

    def test_replay_evidence(self):
        from brief import count_samples
        player=self.get('/assets/player.js').decode()
        self.assertNotIn('geolocation',player)
        for name in ['replay.js','player.js','replay-proof.json','recorded-weather.json']:
            self.assertIn('/assets/'+name,self.get('/service-worker.js').decode())
        trace=json.loads(self.get('/assets/replay-proof.json'))
        self.assertIn('Synthetic',trace['scenario'])
        self.assertEqual(trace['result']['tool_calls'][0]['result'],count_samples(trace['input']['samples']))
        self.assertEqual(trace['result']['sdk_tool_results'],2)
        self.assertFalse(trace['result']['llm_inference_performed'])
        self.assertEqual(len(json.loads(self.get('/assets/recorded-weather.json'))['samples']),5)

    def test_voice_files_and_consent(self):
        import re
        page=self.get('/').decode()
        for name in ('tiles','routing','weather'):
            self.assertNotIn('checked',re.search('<input[^>]*id="'+name+'"[^>]*>',page).group(0))
        voices=json.loads(self.get('/assets/phrases.json'))
        for language in ['hi','mr','en']:
            for key in ['low','fog','lost','gps','start','test']:
                self.assertTrue(voices[language][key])
                self.assertGreater(len(self.get('/assets/voice/'+language+'-'+key+'.mp3')),500)
