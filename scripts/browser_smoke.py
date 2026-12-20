"""Optional local Chromium smoke tests; no downloads or outside requests."""
import os, sys, threading, base64, struct, zlib, time
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"src"))
from app import Handler
os.environ["FROST_ALLOW_EXTERNAL_APIS"]="0"
os.environ["FROST_ENABLE_STRANDS"]="0"
server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
base=f"http://127.0.0.1:{server.server_port}"
def chunk(kind,data):
    return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data)&0xffffffff)
png=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",32,32,8,2,0,0,0))+chunk(b"IDAT",zlib.compress((b"\x00"+b"\x80\x80\x80"*32)*32))+chunk(b"IEND",b"")
def wait(page, condition, timeout=12):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if page.evaluate(condition): return
        page.wait_for_timeout(100)
    raise AssertionError(condition)

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=["--no-sandbox","--disable-background-networking","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
        for width,height in [(1366,900),(390,844)]:
            ctx=browser.new_context(viewport={"width":width,"height":height},permissions=["camera"])
            errors=[]; external=[]
            ctx.route("**/*",lambda r: r.continue_() if r.request.url.startswith(base+"/") else (external.append(r.request.url),r.abort()))
            page=ctx.new_page();page.on("pageerror",lambda exc: errors.append(str(exc)))
            page.goto(base+"/")
            wait(page,"document.querySelector('#roadSummary').textContent.includes('63.2 km')")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not page.locator("#tiles").is_checked() and not page.locator("#weather").is_checked()
            page.locator("#openReplay").click()
            wait(page,"document.querySelector('#play').textContent==='Pause'")
            page.locator("#play").click()
            page.locator("#closeReplay").click()
            page.goto(base+"/lab.html")
            wait(page,"document.querySelectorAll('.route-card').length===3")
            assert page.locator("#routeMap").is_visible() and page.locator("#roadScene").is_visible()
            page.locator(".route-card").nth(1).click()
            assert page.locator(".route-card").nth(1).get_attribute("aria-pressed")=="true"
            assert "Ridge Road" in page.locator("#routeDetail").inner_text()
            page.locator("#mapPlus").click();page.locator("#mapMinus").click();page.locator("#mapReset").click()
            page.locator("#fogLayer").click();page.locator("#fogLayer").click()
            page.locator("#destinationSearch").fill("Old town");page.locator("#mapSearch").click()
            assert "Old town" in page.locator("#routeDetail").inner_text()
            page.locator("#v").fill("30");page.locator("#s").fill("80")
            assert "30 m" in page.locator("#metricVisibility").inner_text()
            page.locator("#s").fill("10");page.locator("#animateBrake").click()
            wait(page,"document.querySelector('#sceneSpeed').textContent.includes('0 km/h')",8)
            if os.environ.get("FROST_SCREENSHOTS"):
                page.locator("#judgeDemo").click();page.wait_for_timeout(300)
                page.evaluate("window.scrollTo({top:0,behavior:'instant'})");page.wait_for_timeout(150)
                page.screenshot(path=os.path.join(os.environ["FROST_SCREENSHOTS"],f"dashboard-{width}.png"))
                page.locator("#twin").scroll_into_view_if_needed();page.screenshot(path=os.path.join(os.environ["FROST_SCREENSHOTS"],f"twin-{width}.png"))
            page.locator("#run").click();wait(page,"document.querySelector('#out').textContent.includes('Stopping distance')")
            page.locator("#routes").click();wait(page,"document.querySelector('#routeResults').textContent.includes('Valley Road')")
            page.locator("#judgeDemo").click();wait(page,"document.querySelector('#judgeDemoResult').textContent.includes('Fictional routes: 3')")
            page.locator("#agent details summary").click();page.locator("#localAgentButton").click();wait(page,"document.querySelector('#localAgentOutput').textContent.includes('evidence_check')")
            for lang in ["en-IN","hi-IN","mr-IN"]:
                page.locator("#language").select_option(lang);page.locator("#copilotResult").evaluate("(el)=>el.textContent=''")
                page.locator("#copilotButton").click();wait(page,"document.querySelector('#copilotResult').textContent.length>20")
            page.locator("#evidenceButton").click();wait(page,"document.querySelector('#evidenceResults').textContent.includes('Stopping distance and route lab')")
            page.locator("#agentStatus").click();wait(page,"document.querySelector('#agentResult').textContent.includes('Strands installed')")
            page.locator(".live-details summary").click();page.locator("#weather").click();wait(page,"document.querySelector('#forecast').textContent.includes('disabled')")
            page.locator("#realRoutes").click();wait(page,"document.querySelector('#realRouteResults').textContent.includes('disabled')")
            page.locator("#routeWeather").click();wait(page,"document.querySelector('#realRouteResults').textContent.includes('disabled')")
            page.locator("#fogFile").set_input_files({"name":"flat.png","mimeType":"image/png","buffer":png})
            wait(page,"document.querySelector('#cameraResult').textContent.includes('Low-detail')")
            page.locator("#cameraSelfTest").click();wait(page,"document.querySelector('#cameraResult').textContent.includes('self-test: PASS')")
            page.locator("#cameraStart").click();wait(page,"document.querySelector('#fogVideo').readyState>=2")
            page.locator("#cameraCapture").click();wait(page,"document.querySelector('#cameraResult').textContent.includes('Contrast')")
            page.locator("#cameraStop").click();assert page.locator("#cameraCapture").is_disabled()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),page.evaluate("""[innerWidth,document.documentElement.scrollWidth,[...document.querySelectorAll('body *')].filter(e=>e.scrollWidth>e.clientWidth+10 && e.clientWidth>0).slice(0,15).map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right,e.scrollWidth,e.clientWidth])]""")
            page.evaluate("navigator.serviceWorker.ready")
            wait(page,"navigator.serviceWorker.controller !== null")
            ctx.set_offline(True);page.reload();page.wait_for_selector("#fogFile")
            page.locator("#run").click();wait(page,"document.querySelector('#out').textContent.includes('Stopping distance')")
            page.locator("#judgeDemo").click();wait(page,"document.querySelector('#judgeDemoResult').textContent.includes('Fictional routes: 3')")
            page.locator("#fogFile").set_input_files({"name":"offline.png","mimeType":"image/png","buffer":png})
            wait(page,"document.querySelector('#cameraResult').textContent.includes('Low-detail')")
            assert not errors,errors
            assert not external,external
            print(f"PASS {width}x{height}: map selection, zoom, search, fog toggle, slider, braking, scenario, demo, agent, multilingual text, network gate, photo, fake camera, offline cached shell; no page errors or external requests")
            ctx.close()
        browser.close()
finally:
    server.shutdown();server.server_close();thread.join()
