# FROST AI · Trip Companion

**Ali Sajjan · v3.0.0 · Winter Hacks 2026**

A commuter leaving Pune can check the forecast at departure and still know little about visibility near the Ghats. FROST samples five points along a road route at estimated travel times. It also speaks area forecast alerts in Hindi, Marathi or English and tells the listener when information drops out.

![Simulated Hindi fog alert over saved Pune–Lonavala road geometry](evidence/replay.jpg)

*In-app replay. The map follows real roads. Fog, movement and the alert sequence in this frame are simulated.*

## Run in a minute

Use Python 3.12 and a modern browser. The base app uses the Python standard library. Extract the ZIP, open a terminal in the folder containing this file and run the following command.

```sh
python src/app.py
```

Open [FROST on localhost](http://127.0.0.1:8000). On Windows you can also double-click `START_WINDOWS.cmd` with Python on PATH. Press Ctrl+C in the server window to stop. The server binds to loopback by default.

1. Choose **Watch 62-second demo**. It uses bundled data and sound. No permissions, sign-in, paid service or AWS account are required to run the local replay.
2. From **Plan your trip**, pan or zoom the saved 63.2 km Pune–Lonavala route. Enable **Street map** only if you want online street detail.
3. Turn on **Weather updates** and select **Check forecast**. Tap a sample for its estimated arrival and model time. The clock uses your device time zone.
4. To plan another route, select **Change route**. Pick a saved place or use decimal latitude and longitude. Grant **OSRM route request** for that request. Where OSRM returns alternatives, **Compare forecasts** checks five approximate points per route and reports coverage, flags and minimum model visibility. No route is certified safe.
5. While parked, select a language and press **Test voice**. For a stationary test, keep Weather updates enabled, select **Start trip with GPS**, then allow location. Keep the screen unlocked and visible. **End trip** stops tracking. **Clear session** restores the sample route and turns off online permissions.

**This is an experimental weather companion.** Never operate it while driving. Let a passenger handle it. A quiet app gives no assurance of visibility. Local fog, a blocked speaker or a suspended browser can defeat the alert. Do not rely on it for steering, braking, speed selection, navigation or emergency response.

## Where AWS fits

The open-source Strands Agents SDK runs locally with a deterministic policy provider. Use a virtual environment if possible. Package installation requires internet. No AWS credentials, model downloads or inference charges are needed.

```sh
python -m pip install -r requirements-strands-optional.txt
python RUN_JUDGE_DEMO.py
python src/app.py
```

On the local app, check the route forecast and choose **Run local Strands brief**. The server accepts a fresh, coordinate-free set of five forecast records. Strands dispatches two tools in order.

| Tool | Result |
| --- | --- |
| `inspect_samples` | Counts received, flagged and unknown points |
| `explain_coverage` | Uses those counts to explain coverage in the selected language |

The runner checks the call order and both success messages in the SDK conversation. The synthetic judge scenario returns **4 of 5 present, 2 flagged, 1 missing**. Compare the [actual tool trace](evidence/judge_demo.txt) with the [separate archived forecast run](evidence/route_brief.json). The workflow runs predictable rules. It performs no generative inference or AWS cloud calls.

A static host serves the browser app and a recorded SDK result. For a fresh SDK run there, choose **Export forecast for local Strands** after checking a route. Move the exported file next to the runner and use the following within 15 minutes.

```sh
python RUN_TRIP_BRIEF.py frost-forecast.json
```

The archived example intentionally expires and cannot be resubmitted as current weather. Run the judge command for a repeatable test. See [SDK setup](STRANDS_LOCAL_SETUP.md).

## How the alerts work

- Route sampling uses road distance at 0%, 25%, 50%, 75% and 100%. Estimated travel time scales linearly with distance. The app uses a current model value for the next 15 minutes, then an hourly value within 30 minutes of estimated arrival. It cannot account for live traffic or unsampled patches.
- During a trip, forecast checks follow the current GPS area independently of the planned route. They refresh about every five minutes or after two kilometres with at least one minute between checks. The app rejects stale or inaccurate fixes and invalid or stale provider data. GPS accuracy over 250 m and fix age over 45 seconds pause area updates.
- Weather codes 45 and 48 trigger a fog message. A model visibility below 1,000 m triggers a low-visibility message. These are prototype notification settings. No field study has calibrated them. Repeated alerts are limited and the first loss of data has its own message.
- Speech uses a local device voice where available with bundled synthesized clips as fallback. Some browsers block sound. Test before departure. Hidden pages suspend monitoring. Background alarms are unsupported.
- The [simulation lab](http://127.0.0.1:8000/lab.html) retains fictional routes, three-language explanations and illustrative stopping physics. With speed v in m/s, stopping distance is 2v + v²/(2μg) using μ = 0.5 and g = 9.81 m/s². Camera analysis measures image contrast only. It cannot establish fog, depth or visibility in metres.

## What leaves the device

The following choices start off. The app requests no paid services and uses no TinyFish credits.

| Choice | Recipient and data |
| --- | --- |
| Street map | OpenStreetMap receives the tile area in view, which may follow your location |
| Weather updates | Open-Meteo receives coordinates rounded to 0.01° for the start or GPS area, plus route samples when requested |
| Find road route | The OSRM public demo receives start and end coordinates to five decimal places |
| GPS permission | The browser and device supply fixes. The app stores no travel history. Your device location service may have its own network behavior |

Providers and the host can see network metadata such as your IP. The app does not upload camera frames or send speech text to a remote synthesis service. The service worker caches first-party demo and interface files. It does not prefetch public map tiles or cache live weather. Browser history, downloads, normal HTTP caching and provider logs are independent of Clear session.

The older Simulation lab has separate Python network adapters. They are disabled by default and unnecessary for the trip page. Keep `FROST_ALLOW_EXTERNAL_APIS` unset. Public demo services are best effort and subject to usage limits. Use this build for small educational trials.

## Verify and build

```sh
python VERIFY.py
python VERIFY.py --full
python scripts/build_site.py dist
```

The first command runs available local checks and reports optional skips. The full run requires Node.js and the pinned Strands SDK. On the tested environment 66 Python tests passed along with five JavaScript suites. See [release verification](RELEASE_VERIFICATION.md). The static bundle requires a root URL on an HTTPS origin for GPS, camera and service worker use. A GitHub repository subpath requires rewriting root-relative paths. Opening index.html as a file or a laptop's HTTP LAN address is unsuitable for those permissions.

## Project guide

| Path | Purpose |
| --- | --- |
| `src/trip.html`, `src/assets/trip.js` | Map, GPS lifecycle, provider consent and audio |
| `src/assets/engine.js` | Route geometry, forecast checks, alert timing and comparisons |
| `src/brief.py`, `src/strands_local.py` | Snapshot validation, policy provider and Strands tools |
| `src/assets/replay.js`, `scripts/export_replay.cjs` | Shared canvas replay and optional MP4 export |
| `src/dashboard.html`, `src/risk.py` | Simulation lab and physics |
| `scripts/validate_field.py`, `data/` | Field matching pipeline with synthetic examples only |

[Demo guide](DEMO_SCRIPT.md) · [Submission draft](SUBMISSION.md) · [Release checklist](SUBMISSION_CHECKLIST.md) · [GitHub guide](GITHUB_PUSH.md) · [Field plan](FIELD_VALIDATION_PLAN.md) · [Credits and data licences](CREDITS.md)

Project code is MIT licensed. Third-party code and data retain the licences listed in [CREDITS.md](CREDITS.md). ChatGPT and OpenAI Codex assisted with engineering, testing, documentation and demo production.
