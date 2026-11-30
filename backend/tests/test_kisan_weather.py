"""Kisan Bol weather alert API tests (demo forecast shape, stage-aware alert level, error codes)."""
import os
import random
from datetime import date, datetime, timedelta, timezone

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    ss = requests.Session()
    ss.headers.update({"Content-Type": "application/json"})
    return ss


def make_farmer(s, district="Nashik", taluka="Niphad"):
    phone = f"97{random.randint(10000000, 99999999)}"
    r = s.post(f"{API}/farmers/session", json={"phone": phone, "language": "en"})
    assert r.status_code == 200, r.text
    fid = r.json()["farmer"]["id"]
    r = s.patch(f"{API}/farmers/{fid}", json={"name": "TEST_Wx", "village": "Ozar", "taluka": taluka,
                                              "district": district})
    assert r.status_code == 200, r.text
    if r.json().get("location_status") == "supported":
        r = s.patch(f"{API}/farmers/{fid}", json={"selected_crop": "soybean", "step": "dashboard"})
        assert r.status_code == 200, r.text
    return fid


def wx(s, fid):
    r = s.get(f"{API}/farmers/{fid}/weather")
    assert r.status_code == 200, r.text
    return r.json()


# --- forecast shape
def test_forecast_shape(s):
    fid = make_farmer(s)
    d = wx(s, fid)
    f = d["forecast"]
    assert f["is_demo"] is True and f["source"] == "demo"
    assert f["location"]["village"] == "Ozar" and f["location"]["district"] == "Nashik"
    assert len(f["days"]) == 5
    today = datetime.now(timezone.utc).date()
    for i, day in enumerate(f["days"]):
        assert date.fromisoformat(day["date"]) == today + timedelta(days=i)
        assert day["condition"] in {"sunny", "partly_cloudy", "cloudy", "rain"}
        assert isinstance(day["rain_expected"], bool)
        assert isinstance(day["temp_max_c"], (int, float)) and isinstance(day["temp_min_c"], (int, float))
    assert f["days"][2]["rain_expected"] is True and f["days"][0]["rain_expected"] is False
    a = d["alert"]
    assert a["level"] == "general" and a["rain_in_days"] == 2 and a["rain_date"] == f["days"][2]["date"]
    assert a["stage"] is None and a["stage_kind"] is None
    assert "_id" not in str(d)


# --- stage-aware levels
def test_fertilizer_needs_confirmation_then_strong(s):
    fid = make_farmer(s)
    r = s.post(f"{API}/farmers/{fid}/diary", json={"text": "aaj khad dala"}).json()
    # fertilizer has core earlier stage (sowing) -> needs confirmation
    assert r["status"] == "needs_confirmation"
    missing = [m["id"] for m in r["missing"]]
    assert wx(s, fid)["alert"]["level"] == "general"
    r = s.post(f"{API}/farmers/{fid}/diary", json={"text": "aaj khad dala", "backfill": missing}).json()
    assert r["status"] == "saved" and r["entry"]["stage"] == "fertilizer"
    a = wx(s, fid)["alert"]
    assert a["level"] == "strong" and a["stage_kind"] == "fertilizer" and a["stage"] == "fertilizer"
    assert a["rain_in_days"] == 2
    # later stage -> back to general
    r = s.post(f"{API}/farmers/{fid}/diary", json={"text": "flowering started"}).json()
    assert r["status"] == "saved", r
    a = wx(s, fid)["alert"]
    assert a["level"] == "general" and a["stage"] == "flowering" and a["stage_kind"] is None


def test_spraying_english_strong(s):
    fid = make_farmer(s)
    s.post(f"{API}/farmers/{fid}/diary", json={"text": "sowing done", "backfill": ["sowing"]})
    r = s.post(f"{API}/farmers/{fid}/diary", json={"text": "sprayed pesticide today"}).json()
    assert r["status"] == "saved" and r["entry"]["stage"] == "spraying", r
    a = wx(s, fid)["alert"]
    assert a["level"] == "strong" and a["stage_kind"] == "spraying"


def test_spraying_hinglish_strong(s):
    fid = make_farmer(s)
    s.post(f"{API}/farmers/{fid}/diary", json={"text": "sowing done", "backfill": ["sowing"]})
    r = s.post(f"{API}/farmers/{fid}/diary", json={"text": "aaj dawai chhidkav kiya"}).json()
    assert r["status"] == "saved", r
    assert r["entry"]["stage"] == "spraying", f"'aaj dawai chhidkav kiya' classified as {r['entry']['stage']}"
    assert wx(s, fid)["alert"]["level"] == "strong"


# --- errors
def test_unknown_farmer_404(s):
    assert s.get(f"{API}/farmers/does-not-exist-xyz/weather").status_code == 404


def test_outside_district_403(s):
    fid = make_farmer(s, district="Pune", taluka="Haveli")
    assert s.get(f"{API}/farmers/{fid}/weather").status_code == 403


def test_seeded_farmer_strong(s):
    r = s.post(f"{API}/farmers/session", json={"phone": "9876500011", "language": "en"})
    if r.status_code != 200 or not r.json().get("existing"):
        pytest.skip("seed farmer 9876500011 missing")
    a = wx(s, r.json()["farmer"]["id"])["alert"]
    assert a["level"] == "strong"
