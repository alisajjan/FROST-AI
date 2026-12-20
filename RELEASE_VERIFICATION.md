# FROST AI v3.0.0 release verification

Checked on 20 December 2026. This is an educational hackathon prototype. No road testing or safety certification has been completed.

| Check | Observed result |
| --- | --- |
| Python 3.12.16 and Strands 1.70.0 | 66 tests passed, including a real SDK run through the local HTTP endpoint |
| Base installation without SDK | 62 passed, four optional tests skipped |
| JavaScript on Node 24.24.0 | Five suites passed. Includes 13 simulated Lab interactions against real loopback HTTP, mocked GPS, speech events, camera and cache contracts |
| Static build | All 43 app shell entries resolved. The offline contract uses a simulated service worker |
| Chrome preview | The public Pune and Lonavala endpoints returned a 63.2 km route from OSRM. Street tiles rendered with the route visible. Open-Meteo provided 5/5 model samples. The Hindi fallback reported playback completed. Session clear restored defaults |
| Small screens | The map and controls rendered at 320, 390 and 430 CSS pixel widths in Chrome frames. The replay opened at 390 px. These checks do not emulate physical sensors |
| Media | 18 voice files decoded. The 62-second H.264/AAC export decoded at 1280×720. Selected frames were inspected |
| Strands proof | Fresh reproduction matched the synthetic trace. Four samples present, two flagged, one missing. No LLM calls |
| Route alternatives | Partial, missing and malformed results checked with fixtures. The live Pune–Lonavala request returned one route, so a live multi-route result was not established |

The browser checks were performed against the static build in the managed preview. Private hosting deployment was confirmed separately. Account-specific permissions and the service worker on a physical phone were not verified.

## Evidence

- [Test log](evidence/v3_tests.txt) and [synthetic SDK output](evidence/judge_demo.txt)
- [Saved model sample](evidence/route_snapshot.json) and [its SDK result](evidence/route_brief.json), 19 December 2026. Model values are forecasts, not measured visibility.
- [Replay trace](src/assets/replay-proof.json) includes a deliberately constructed test input. The replay never starts GPS.
- Historical files in evidence/legacy-v2 document earlier lab work only.

## Gaps and next validation

1. Test a physical Android phone and audio output while parked. Check location denied, voice disabled, lost signal, hidden page, GPS recovery and End trip.
2. Confirm install, offline restart and reconnection on that device. Check the actual camera and permission lifecycle while stationary. Contrast has no calibrated relationship to visibility.
3. Record consented, independent instrument observations at fixed locations. Follow [the validation plan](FIELD_VALIDATION_PLAN.md) and report sampling gaps, errors, missed events and false alerts. The bundled data checks the matching pipeline only.
4. Validate alert timing, pronunciation and usability with Hindi, Marathi and English speakers. No claim of reduced crashes, road safety, visibility accuracy or travel-time accuracy is made.
