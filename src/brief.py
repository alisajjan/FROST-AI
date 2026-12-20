"""Forecast-only route briefing. No location or route identifiers enter Strands."""
from time import time
import math,os
from strands_local import _run_tools

def validate(payload,now=None):
    now=int(time()) if now is None else now
    if not isinstance(payload,dict) or set(payload)!={'checked','samples','language'}:
        raise ValueError('Expected a minimal five-point snapshot.')
    checked=payload['checked']
    if type(checked)!=int or not -60<=now-checked<=900:raise ValueError('Snapshot expired. Refresh the route forecast.')
    rows=payload['samples']
    if not isinstance(rows,list) or len(rows)!=5 or payload['language'] not in ('en','mr','hi'):raise ValueError('Invalid language or sample count.')
    for row in rows:
        if row is None:continue
        if not isinstance(row,dict) or set(row)!={'vis','time','code','eta'}:raise ValueError('Invalid row fields.')
        v,t,c,e=(row[k] for k in ('vis','time','code','eta'))
        if type(v) not in (float,int) or not 0<=v<=200000 or type(c)!=int or not 0<=c<=99:raise ValueError('Bad weather data.')
        if type(t)!=int or type(e)!=int or not checked<=e<=checked+172800 or t<checked-1800 or abs(t-e)>2700:raise ValueError('Forecast time mismatch.')
    return rows

def count_samples(rows):
    valid=[r for r in rows if r is not None]
    return {'covered':len(valid),'unknown':5-len(valid),'signals':sum(r['code'] in (45,48) or r['vis']<1000 for r in valid)}

def run_brief(payload):
    rows=validate(payload)
    os.environ["OTEL_SDK_DISABLED"]="true"
    from strands import tool
    trace=[]
    @tool
    def inspect_samples()->dict:
        """Count valid, missing and low-visibility forecast samples."""
        value=count_samples(rows)
        trace.append({'tool':'inspect_samples','result':value})
        return value
    @tool
    def explain_coverage(language:str)->dict:
        """Explain the computed forecast coverage and uncertainty."""
        r=trace[0]['result']
        a,b,c=r['covered'],r['signals'],r['unknown']
        msg={'en':f'{a}/5 forecast points. {b} flagged for fog or low visibility. {c} missing. Local fog can be missed.',
             'hi':f'पाँच में से {a} जगहों का अनुमान मिला। {b} जगह कोहरे या कम दृश्यता का संकेत है। {c} जगह डेटा नहीं मिला। स्थानीय कोहरा छूट सकता है।',
             'mr':f'पाचपैकी {a} ठिकाणांचा अंदाज मिळाला. {b} ठिकाणी धुके किंवा कमी दृश्यमानतेचे संकेत आहेत. {c} ठिकाणांची माहिती नाही. स्थानिक धुके दिसून येईलच असे नाही.'}[language]
        value={'text':msg,'language':language}
        trace.append({'tool':'explain_coverage','result':value})
        return value
    return _run_tools([inspect_samples,explain_coverage],[('inspect_samples',{}),('explain_coverage',{'language':payload['language']})],trace,'Model forecast coverage')
