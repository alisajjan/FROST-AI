import unittest,sys,importlib.util,time,socket
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from brief import run_brief,validate,count_samples
class BriefTests(unittest.TestCase):
 def setUp(self):
  now=int(time.time())
  self.d={'samples':[{'time':now,'eta':now,'code':code,'vis':v} for code,v in ((45,2500),(1,400),(1,1000),(0,40000))]+[None],'checked':now,'language':'hi'}
 def test_missing_and_signals(self):
  self.assertEqual(count_samples(validate(self.d)),{'covered':4,'signals':2,'unknown':1})
 def test_invalid(self):
  for key,value in [('checked',0),('language','zz'),('coords',[18,73]),('samples',[None])]:
   with self.assertRaises(ValueError):validate(dict(self.d,**{key:value}))
 def test_stale_row(self):
  self.d['samples'][0]['time']-=3600
  with self.assertRaises(ValueError):validate(self.d)
 def test_infinite(self):
  self.d['samples'][0]['vis']=float('nan')
  with self.assertRaises(ValueError):validate(self.d)
 @unittest.skipUnless(importlib.util.find_spec('strands'),'Optional SDK')
 def test_real_brief(self):
  orig=socket.socket.connect
  def guard(s,a):
   if s.family in (socket.AF_INET,socket.AF_INET6):raise AssertionError('IP attempted')
   return orig(s,a)
  with patch.object(socket.socket,'connect',guard),patch('socket.getaddrinfo',side_effect=AssertionError('DNS attempted')):
   for lang in ('en','hi','mr'):
    r=run_brief(dict(self.d,language=lang))
    self.assertTrue(r['tool_verified'])
    self.assertEqual(r['sdk_tool_results'],2)
    self.assertEqual(r['tool_calls'][0]['result']['unknown'],1)
    self.assertEqual(r['tool_calls'][1]['result']['language'],lang)
