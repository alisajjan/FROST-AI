# Winter Hacks video guide

**Suggested title** — FROST AI | What if the fog is halfway home? | AWS Strands Agents | Ali Sajjan

**YouTube description**

A 63.2 km trip from Pune to Lonavala illustrates why a single city forecast can miss part of the journey. FROST AI checks five forecast points, speaks area alerts and tells you when data is missing. Watch the recorded AWS Strands Agents tool results at 0:41. A deterministic local policy runs the two tools without paid inference.

This is the app's rendered replay. It includes real road geometry, an archived forecast and clearly simulated movement and fog. It cannot measure road visibility or replace driving judgment.

Map data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright, ODbL 1.0. Routing by OSRM. Weather data adapted from https://open-meteo.com/, CC BY 4.0. Voice prompts synthesized with eSpeak NG. More credits in the repository.

## Optional narration for Ali

The supplied MP4 includes in-app voices and English captions. You can speak these short lines in the gaps. Keep the original alerts audible.

| Time | Suggested words |
| --- | --- |
| 0:03–0:07 | “I'm Ali. What if the fog is halfway home?” |
| 0:07–0:16 | “This is the Pune to Lonavala road. These five archived forecasts use estimated arrival times. Watch what happens when we simulate a change.” |
| 0:16–0:41 | Let the Marathi, Hindi and English prompts play. Point out that the app speaks when data disappears. |
| 0:41–0:52 | “AWS Strands runs two tools locally. One checks coverage, the next explains it. Four samples came back. Two have alerts, and one is missing.” |
| 0:52–1:02 | “The SDK confirmed both tools. You can reproduce this with one command. It's an early forecast companion. Real road testing is still ahead.” |

For stronger live evidence, append a short personal screen recording while parked. In the Python app enable Weather updates, check a route, run the Strands brief and show the result. If the service is unavailable, run `python RUN_JUDGE_DEMO.py` and show both tool results with the synthetic label. Avoid showing your location, personal folders or credentials. Keep the complete video under 3 minutes.

## Reproduce the MP4

The renderer reads the same assets and tool proof as the in-app replay. With Node, FFmpeg on PATH and @napi-rs/canvas 1.2.1 installed locally, run the following.

```sh
node scripts/export_replay.cjs FROST_AI_Winter_Hacks_Demo.mp4
```

To refresh the synthetic proof deliberately, run `python RUN_JUDGE_DEMO.py --save` first with the pinned SDK. This replaces the saved fixture with a new recorded tool result. Keep real forecast data separate.
