"""Weather service layer.

Public interface (keep it stable, the UI depends only on this shape):
    get_forecast(location: dict) -> Forecast dict
    rain_alert(forecast: dict, current_stage: str | None) -> Alert dict

Plugging in a real source (e.g. IMD district forecast):
    1. Write a class with `name`, `is_demo = False` and `get_forecast(location)` returning the same
       Forecast shape (see MockWeatherProvider).
    2. Register it in PROVIDERS and set WEATHER_PROVIDER=<name> in backend/.env.
No UI change is needed. Until then ONLY the clearly labelled demo provider is used.

Forecast shape:
    {"source": str, "is_demo": bool, "location": {...}, "generated_at": iso-datetime,
     "days": [{"date": "YYYY-MM-DD", "condition": "sunny|partly_cloudy|cloudy|rain",
               "rain_expected": bool, "temp_max_c": float | None, "temp_min_c": float | None}]}
"""
import os
from datetime import date, datetime, timedelta, timezone
from typing import Protocol

RAIN_WINDOW_DAYS = 2                      # rain within this many days triggers an alert
SENSITIVE_STAGES = {"fertilizer", "spraying"}  # diary stages where rain washes inputs away


class WeatherProvider(Protocol):
    name: str
    is_demo: bool

    def get_forecast(self, location: dict) -> dict: ...


class MockWeatherProvider:
    """DEMO ONLY. Fixed pattern relative to today: rain on day +2. Not a real forecast."""
    name = "demo"
    is_demo = True
    # (condition, rain_expected, temp_max, temp_min) — illustrative values, labelled "Demo forecast" in UI
    _PATTERN = [("partly_cloudy", False, 31, 23), ("cloudy", False, 30, 23), ("rain", True, 27, 22),
                ("rain", True, 27, 22), ("partly_cloudy", False, 29, 22)]

    def get_forecast(self, location: dict) -> dict:
        today = datetime.now(timezone.utc).date()
        days = [{"date": (today + timedelta(days=i)).isoformat(), "condition": c, "rain_expected": r,
                 "temp_max_c": hi, "temp_min_c": lo} for i, (c, r, hi, lo) in enumerate(self._PATTERN)]
        return {"source": self.name, "is_demo": self.is_demo, "location": location,
                "generated_at": datetime.now(timezone.utc).isoformat(), "days": days}


PROVIDERS: dict[str, WeatherProvider] = {"demo": MockWeatherProvider()}


def _provider() -> WeatherProvider:
    return PROVIDERS.get(os.environ.get("WEATHER_PROVIDER", "demo"), PROVIDERS["demo"])


def get_forecast(location: dict) -> dict:
    """location: {"village", "taluka", "district", "state"} (any may be None)."""
    return _provider().get_forecast(location)


def rain_alert(forecast: dict, current_stage: str | None) -> dict:
    """Stage-aware rain alert.

    level: "none"    – no rain within RAIN_WINDOW_DAYS
           "general" – rain soon; general caution about fertiliser/pesticide
           "strong"  – rain soon AND farmer's current diary stage is fertilizer/spraying
    """
    today = datetime.now(timezone.utc).date()
    rain_day = None
    for d in forecast.get("days", []):
        offset = (date.fromisoformat(d["date"]) - today).days
        if 0 <= offset <= RAIN_WINDOW_DAYS and d.get("rain_expected"):
            rain_day = (offset, d["date"])
            break
    if rain_day is None:
        return {"level": "none", "rain_in_days": None, "rain_date": None, "stage": current_stage, "stage_kind": None}
    sensitive = current_stage in SENSITIVE_STAGES
    return {"level": "strong" if sensitive else "general", "rain_in_days": rain_day[0], "rain_date": rain_day[1],
            "stage": current_stage, "stage_kind": current_stage if sensitive else None}
