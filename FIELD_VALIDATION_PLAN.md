# Field validation protocol — not yet executed

1. Obtain explicit consent before collecting location or camera imagery. Avoid faces, license plates and precise personal travel traces.
2. Collect independent, timestamped roadside visibility measurements with documented instrument and method. Landmark estimates must be tagged separately and never used as equivalent ground truth.
3. Record local timezone, coordinates, elevation if known, measurement uncertainty, weather forecast issue time and valid time.
4. Match forecast locations and times to observations without leaking future data.
5. Hold out different dates and locations; report MAE, bias, coverage, sample size and uncertainty. Do not fabricate accuracy.
6. Separately test camera cues against independent observations across daylight, night, rain, glare and camera devices.
7. Validate accessibility, browser permissions, network failure, mobile performance, service-worker caching and privacy.
8. Keep all travel/safety messaging explicitly experimental until professional validation.

Use `src/field_validation.py` to validate schema; it intentionally does NOT compute fake accuracy.

The v1.1.0 executable `scripts/validate_field.py` matches timezone-aware instrument observations against prior-issued forecast records, filters distance, time and quality, and reports matched coverage and descriptive errors. The bundled fixture is synthetic only. No live or independently obtained paired data were available.
