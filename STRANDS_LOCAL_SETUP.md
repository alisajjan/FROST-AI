# Local Strands execution

Python 3.12 was used for release verification. Run the commands below in the project folder. On Windows, if you created a virtual environment, replace python with .venv\Scripts\python.exe in each command. Installing the pinned package downloads dependencies. Running the offline workflow uses no cloud services.

```sh
python -m pip install -r requirements-strands-optional.txt
python RUN_JUDGE_DEMO.py
python RUN_STRANDS_POLICY.py --visibility 90 --speed 55 --lang hi
python VERIFY.py --full
```

The first runner uses a synthetic route with two alerts and a missing record. The second uses a stopping-distance scenario. Both use the installed Strands Agents SDK with a custom, deterministic Model provider. The provider schedules the two tools for each use case. Strands dispatches them, records their results and completes the agent loop. The application validates the SDK tool-result messages. No default Bedrock model, credentials or paid inference is involved.

The static demo replays the previously verified result. For a fresh web workflow, start the server with the same Python interpreter, enable weather, check a route and run its local brief. A missing SDK returns an availability error. A downloaded snapshot can also be processed with `python RUN_TRIP_BRIEF.py frost-forecast.json` before its 15-minute expiry.

The separate optional Ollama adapter is unverified and unnecessary. Leave FROST_ENABLE_STRANDS unset. The deterministic Strands workflow does not use that flag.

[Strands Agents Python SDK](https://github.com/strands-agents/sdk-python)
