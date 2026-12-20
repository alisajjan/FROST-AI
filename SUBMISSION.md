# FROST AI — What if the fog is halfway home?

**Ali Sajjan · Winter Hacks 2026**

A Pune commuter can leave under clear skies and meet very different conditions on the way to Lonavala. Checking one city's weather misses that question. Repeatedly looking at a phone on the road creates another problem.

FROST checks visibility forecasts at five places along a road route, matched to approximate arrival times. Where road alternatives exist, it shows flagged samples and gaps for each route. While the page is visible, optional GPS updates can trigger spoken forecasts in Hindi, Marathi or English. The companion also reports when it loses reliable information. All three online services are opt-in. A bundled map and replay let someone explore the idea without sharing a location.

AWS open-source Strands Agents runs locally. A deterministic provider asks Strands to call two Python tools. The first counts coverage and visibility flags. The second turns the counts into a short explanation in the selected language. The app checks the SDK's tool-result messages. No paid inference or cloud account is required.

The video uses the app's replay, real Pune–Lonavala geometry and an archived Open-Meteo forecast. It then simulates reduced visibility, fog and missing data, and shows a recorded Strands run. The model can miss local fog. Road-level accuracy remains unvalidated.

**AI assistance** — ChatGPT and OpenAI Codex assisted with planning, code, debugging, tests, documentation and demo production. Data and library credits are in CREDITS.md.
