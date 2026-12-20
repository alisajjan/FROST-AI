"""Educational fog exposure calculator. Not driving advice."""
def evaluate(visibility_m: float, speed_kmh: float, friction: float = 0.5):
    if not (1 <= visibility_m <= 100000 and 0 <= speed_kmh <= 200 and 0.1 <= friction <= 1):
        raise ValueError('Inputs outside supported range')
    speed_ms = speed_kmh / 3.6
    reaction_m = speed_ms * 2.0
    braking_m = speed_ms ** 2 / (2 * friction * 9.81)
    stop_m = reaction_m + braking_m
    margin_m = visibility_m - stop_m
    label = 'Critical' if margin_m < 0 else 'Caution' if margin_m < stop_m * 0.5 else 'Lower'
    return {'stopping_distance_m': round(stop_m, 1), 'visibility_margin_m': round(margin_m, 1), 'scenario_label': label, 'disclaimer': 'Illustrative physics scenario; not validated road-safety advice.'}
