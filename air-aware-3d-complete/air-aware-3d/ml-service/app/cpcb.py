from typing import Optional, Dict, Tuple

CPCB_BREAKPOINTS = {
    "PM2.5": [(0, 30, 0, 50), (30, 60, 51, 100), (60, 90, 101, 200), (90, 120, 201, 300), (120, 250, 301, 400), (250, 500, 401, 500)],
    "PM10": [(0, 50, 0, 50), (50, 100, 51, 100), (100, 250, 101, 200), (250, 350, 201, 300), (350, 430, 301, 400), (430, 600, 401, 500)],
    "NO2": [(0, 40, 0, 50), (40, 80, 51, 100), (80, 180, 101, 200), (180, 280, 201, 300), (280, 400, 301, 400), (400, 600, 401, 500)],
    "O3": [(0, 50, 0, 50), (50, 100, 51, 100), (100, 168, 101, 200), (168, 208, 201, 300), (208, 748, 301, 400), (748, 1000, 401, 500)],
    "CO": [(0, 1.0, 0, 50), (1.0, 2.0, 51, 100), (2.0, 10.0, 101, 200), (10.0, 17.0, 201, 300), (17.0, 34.0, 301, 400), (34.0, 50.0, 401, 500)],
    "SO2": [(0, 40, 0, 50), (40, 80, 51, 100), (80, 380, 101, 200), (380, 800, 201, 300), (800, 1600, 301, 400), (1600, 2000, 401, 500)],
}


def calculate_sub_index(pollutant: str, concentration: Optional[float]) -> Optional[int]:
    if concentration is None or concentration < 0:
        return None
    ranges = CPCB_BREAKPOINTS.get(pollutant)
    if not ranges:
        return None
    for bp_lo, bp_hi, i_lo, i_hi in ranges:
        if concentration <= bp_hi:
            ratio = (i_hi - i_lo) / (bp_hi - bp_lo)
            return round(ratio * (concentration - bp_lo) + i_lo)
    bp_lo, bp_hi, i_lo, i_hi = ranges[-1]
    extra_ratio = (i_hi - i_lo) / (bp_hi - bp_lo)
    return min(999, round(extra_ratio * (concentration - bp_lo) + i_lo))


def classify_cpcb_aqi(aqi: int) -> str:
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Satisfactory"
    if aqi <= 200:
        return "Moderate"
    if aqi <= 300:
        return "Poor"
    if aqi <= 400:
        return "Very Poor"
    return "Severe"


def compute_cpcb_aqi(pollutants: Dict[str, Optional[float]]) -> Tuple[Optional[int], str]:
    subs = [
        calculate_sub_index(code, pollutants.get(code))
        for code in ("PM2.5", "PM10", "NO2", "SO2", "CO", "O3")
    ]
    valid_subs = [s for s in subs if s is not None]
    if not valid_subs:
        return None, "Unavailable"
    aqi = max(valid_subs)
    return aqi, classify_cpcb_aqi(aqi)
