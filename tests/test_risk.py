import sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from risk import evaluate
class RiskTests(unittest.TestCase):
    def test_zero_speed(self):self.assertEqual(evaluate(100,0)['stopping_distance_m'],0)
    def test_faster_stops_longer(self):self.assertGreater(evaluate(100,100)['stopping_distance_m'],evaluate(100,40)['stopping_distance_m'])
    def test_low_visibility(self):self.assertEqual(evaluate(10,100)['scenario_label'],'Critical')
    def test_invalid(self):
        with self.assertRaises(ValueError):evaluate(-1,60)
if __name__=='__main__':unittest.main()
