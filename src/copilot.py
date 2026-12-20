"""Local, deterministic multilingual explainer. No LLM or AWS claims."""
MESSAGES={
"hi":{"intro":"यह एक रिसर्च सिमुलेशन है।","low":"सिमुलेशन में दृश्यता और रुकने की दूरी के बीच पर्याप्त अंतर है।","high":"सिमुलेशन में रुकने की दूरी दृश्यता के करीब या उससे अधिक है।","end":"यह वास्तविक ड्राइविंग सलाह नहीं है।"},
"en":{"intro":"This is a research simulation.","low":"The simulated visibility margin is positive.","high":"The simulated stopping distance is close to or exceeds visibility.","end":"This is not real-world driving advice."},
"mr":{"intro":"हे संशोधनासाठीचे सिम्युलेशन आहे.","low":"सिम्युलेशनमध्ये दृश्यतेचे अंतर सकारात्मक आहे.","high":"सिम्युलेशनमध्ये थांबण्याचे अंतर दृश्यतेजवळ किंवा त्यापेक्षा जास्त आहे.","end":"हा प्रत्यक्ष वाहन चालवण्याचा सल्ला नाही."}}
def explain(visibility_m,speed_kmh,language="hi"):
 from risk import evaluate
 if language not in MESSAGES:raise ValueError("Unsupported language")
 r=evaluate(float(visibility_m),float(speed_kmh))
 m=MESSAGES[language]
 sentence=m["low"] if r["scenario_label"]=="Lower" else m["high"]
 return {"language":language,"text":f'{m["intro"]} {sentence} {m["end"]}',
 "scenario":r,"agent":"deterministic-local","safety":"not navigation advice"}
