"""New, standalone zero-dependency hackathon prototype."""
import json, mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from risk import evaluate
from weather import forecast
from routes import compare_routes
from real_routes import fetch_routes
from route_weather import compare_exposure
from evidence import report
from copilot import explain
from agent_adapter import status as agent_status
from demo import demo
from brief import run_brief
from local_agent import run_scenario
from strands_local import run_strands_scenario
from field_validation import compare
from urllib.parse import urlsplit, parse_qs
from network_policy import external_enabled

from pathlib import Path
ROOT = Path(__file__).resolve().parent
PAGE = (ROOT/'trip.html').read_text(encoding='utf-8')
LAB = (ROOT/'dashboard.html').read_text(encoding='utf-8')
ASSETS = {'/'+p.relative_to(ROOT).as_posix():p for p in (ROOT/'assets').rglob('*') if p.is_file() and not p.is_symlink()}

class Handler(BaseHTTPRequestHandler):
    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://tile.openstreetmap.org; media-src 'self' blob:; connect-src 'self' https://router.project-osrm.org https://api.open-meteo.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        super().end_headers()

    def json_response(self, code, result):
        data=json.dumps(result, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):
        # Do not log submitted coordinates or request query strings.
        pass
    def do_GET(self):
        path=urlsplit(self.path).path
        if path in ('/api/forecast','/api/road-routes','/api/route-weather') and not external_enabled():
            self.json_response(403, {"error":"External APIs disabled. Explicit owner permission required."})
            return
        if path in ASSETS:
            file=ASSETS[path]
            data=file.read_bytes()
            self.send_response(200)
            mime={'.js':'application/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg'}.get(file.suffix,mimetypes.guess_type(file.name)[0] or 'application/octet-stream')
            self.send_header('Content-Type',mime)
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if path in ('/manifest.webmanifest','/service-worker.js','/camera.js','/icon.svg','/offline-core.js','/offline-data.json','/icon-192.png','/icon-512.png','/dashboard.css','/visual.js'):
            from pathlib import Path
            content=(Path(__file__).parent/path.lstrip('/')).read_bytes()
            self.send_response(200);self.send_header('Content-Type','application/manifest+json' if path.endswith('webmanifest') else 'image/svg+xml' if path.endswith('.svg') else 'application/json' if path.endswith('.json') else 'image/png' if path.endswith('.png') else 'text/css; charset=utf-8' if path.endswith('.css') else 'application/javascript')
            self.send_header('Content-Length',str(len(content)));self.end_headers();self.wfile.write(content);return
        if path == '/api/strands-agent':
            try:
                q=parse_qs(urlsplit(self.path).query)
                result=run_strands_scenario(q['visibility'][0],q['speed'][0],q.get('lang',['en'])[0])
                self.json_response(200,result)
            except (ValueError,KeyError,IndexError,TypeError,OverflowError) as exc:
                self.json_response(400,{"error":str(exc)})
            except ImportError:
                self.json_response(503,{"error":"Install the optional Strands SDK locally. No external fallback."})
            except Exception:
                self.json_response(500,{"error":"Local Strands workflow failed; no execution claim or cloud fallback."})
            return
        if path == '/api/local-agent':
            try:
                q=parse_qs(urlsplit(self.path).query)
                result=run_scenario(q['visibility'][0],q['speed'][0],q.get('lang',['hi'])[0]);code=200
            except (ValueError,KeyError,IndexError,OverflowError) as exc:
                result={"error":str(exc)};code=400
            data=json.dumps(result,ensure_ascii=False).encode('utf-8')
            self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8')
            self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if path == '/api/demo':
            data=json.dumps(demo(),ensure_ascii=False).encode('utf-8')
            self.send_response(200);self.send_header('Content-Type','application/json; charset=utf-8')
            self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if path == '/api/agent-status':
            data=json.dumps(agent_status()).encode()
            self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if path == '/api/copilot':
            try:
                q=parse_qs(urlsplit(self.path).query)
                result=explain(q['visibility'][0],q['speed'][0],q.get('lang',['hi'])[0]);code=200
            except (ValueError,KeyError,IndexError,OverflowError) as e:
                result={"error":str(e)};code=400
            data=json.dumps(result).encode()
            self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if path == '/api/evidence':
            data=json.dumps(report()).encode()
            self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return

        if urlsplit(self.path).path == '/api/route-weather':
            try:
                q=parse_qs(urlsplit(self.path).query)
                road=fetch_routes(q['slat'][0],q['slon'][0],q['elat'][0],q['elon'][0])
                result=compare_exposure(road['routes'][:2]); status=200
            except (ValueError,KeyError,IndexError,TimeoutError,OSError) as exc:
                result={'error':str(exc)}; status=400
            data=json.dumps(result).encode()
            self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if urlsplit(self.path).path == '/api/road-routes':
            try:
                q=parse_qs(urlsplit(self.path).query)
                result=fetch_routes(q['slat'][0],q['slon'][0],q['elat'][0],q['elon'][0]); status=200
            except (ValueError,KeyError,IndexError,TimeoutError,OSError) as exc:
                result={'error':str(exc)}; status=400
            data=json.dumps(result).encode()
            self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if urlsplit(self.path).path == '/api/routes':
            data=json.dumps(compare_routes()).encode()
            self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if urlsplit(self.path).path == '/api/forecast':
            try:
                q=parse_qs(urlsplit(self.path).query)
                result=forecast(q['lat'][0],q['lon'][0]); status=200
            except (ValueError,KeyError,IndexError,TimeoutError,OSError) as exc:
                result={'error':str(exc)}; status=400
            data=json.dumps(result).encode()
            self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if path not in ('/','/lab.html'):
            self.send_error(404); return
        data=(PAGE if path=="/" else LAB).encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_POST(self):
        if self.path=='/api/trip-brief':
            try:
                n=int(self.headers.get('Content-Length',0))
                if self.headers.get_content_type()!='application/json' or not 0<n<=4096:raise ValueError('Expected a small JSON body.')
                result=run_brief(json.loads(self.rfile.read(n)))
            except (ValueError,TypeError,OverflowError) as exc:
                self.json_response(400,{"error":str(exc)})
            except ImportError:
                self.json_response(503,{"error":"Install the optional Strands package locally."})
            except Exception:
                self.json_response(500,{"error":"Local tool execution could not be verified."})
            else:self.json_response(200,result)
            return
        if self.path != '/api/evaluate':
            self.send_error(404);return
        try:
            length=int(self.headers.get('Content-Length','0'))
            if length < 1 or length > 4096: raise ValueError('Invalid request size')
            payload=json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or any(isinstance(payload.get(k), bool) for k in ('visibility_m','speed_kmh')):
                raise ValueError('Expected numeric visibility_m and speed_kmh')
            result=evaluate(float(payload['visibility_m']),float(payload['speed_kmh']))
            status=200
        except (ValueError,TypeError,KeyError,OverflowError) as exc:
            result={'error':str(exc)};status=400
        data=json.dumps(result).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)

if __name__=='__main__':
    import argparse
    cli=argparse.ArgumentParser(description='Run FROST on localhost or a trusted private LAN')
    cli.add_argument('--lan',action='store_true',help='Allow devices on a trusted LAN to connect')
    cli.add_argument('--port',type=int,default=8000)
    args=cli.parse_args()
    host='0.0.0.0' if args.lan else '127.0.0.1'
    print(f'Open http://127.0.0.1:{args.port}'+(' · LAN enabled (trusted network only)' if args.lan else ''))
    ThreadingHTTPServer((host,args.port),Handler).serve_forever()
