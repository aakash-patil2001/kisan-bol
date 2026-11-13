"""Kisan Bol backend API regression tests (session, parse, location, recommendations, diary, progress, schemes, tts)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
CREATED = []


@pytest.fixture(scope="module")
def s():
    ss = requests.Session()
    ss.headers.update({"Content-Type": "application/json"})
    return ss


def new_farmer(s, phone, lang="en"):
    r = s.post(f"{API}/farmers/session", json={"phone": phone, "language": lang})
    assert r.status_code == 200, r.text
    f = r.json()["farmer"]
    CREATED.append(f["id"])
    return f


@pytest.fixture(scope="module")
def active(s):
    f = new_farmer(s, "9000000091")
    r = s.patch(f"{API}/farmers/{f['id']}", json={"name": "TEST_Ramesh", "village": "Ozar", "taluka": "Niphad",
                                                  "district": "Nashik"})
    assert r.status_code == 200
    assert r.json()["location_status"] == "supported"
    r = s.patch(f"{API}/farmers/{f['id']}", json={"land": {"value": 5, "unit": "acres"}, "step": "crop",
                                                  "selected_crop": "maize"})
    assert r.status_code == 200, r.text
    return r.json()


# --- content / session
def test_content(s):
    d = s.get(f"{API}/content").json()
    assert len(d["crops"]) >= 5 and "schemes" in d and "talukas" in d


def test_session_invalid_phone(s):
    assert s.post(f"{API}/farmers/session", json={"phone": "12345", "language": "en"}).status_code == 422
    assert s.post(f"{API}/farmers/session", json={"phone": "5000000000", "language": "en"}).status_code == 422


def test_session_resume(s):
    f = new_farmer(s, "9000000092", "hi")
    r = s.post(f"{API}/farmers/session", json={"phone": "9000000092", "language": "en"}).json()
    assert r["existing"] is True and r["farmer"]["id"] == f["id"] and "_id" not in r["farmer"]


# --- parsing
def test_parse_intro_nashik(s):
    d = s.post(f"{API}/parse/intro", json={"text": "My name is Ramesh. I live in a village near Nashik. I have a farm in Nashik district."}).json()
    assert d["name"] == "Ramesh" and d["district"] == "Nashik" and d["location_status"] == "supported"


def test_parse_intro_outside(s):
    d = s.post(f"{API}/parse/intro", json={"text": "I am Anil from Pune"}).json()
    assert d["name"] == "Anil" and d["location_status"] == "outside"


def test_parse_intro_unknown(s):
    d = s.post(f"{API}/parse/intro", json={"text": "My name is Sita, farm in Rampur"}).json()
    assert d["name"] == "Sita" and d["location_status"] == "unknown"


@pytest.mark.parametrize("text,issue", [("5", "missing_unit"), ("500 acres", "very_large"), ("5 acres", None),
                                        ("2 hectares", None)])
def test_parse_land(s, text, issue):
    assert s.post(f"{API}/parse/field", json={"field": "land", "text": text}).json()["issue"] == issue


def test_parse_budget(s):
    d = s.post(f"{API}/parse/field", json={"field": "budget", "text": "₹10"}).json()
    assert d["issue"] == "suspicious_low" and d["options"] == [10000, 100000, 1000000]
    d = s.post(f"{API}/parse/field", json={"field": "budget", "text": "100 crore"}).json()
    assert d["issue"] == "suspicious_high"
    d = s.post(f"{API}/parse/field", json={"field": "budget", "text": "50000"}).json()
    assert d["issue"] is None and d["amount"] == 50000


def test_parse_crops_false_positive(s):
    # 'us' alias for sugarcane should not match words like 'use'
    d = s.post(f"{API}/parse/field", json={"field": "crops", "text": "I use onion"}).json()
    assert d["crops"] == ["onion"], d


# --- location gating
def test_outside_farmer_blocked(s):
    f = new_farmer(s, "9000000093")
    r = s.patch(f"{API}/farmers/{f['id']}", json={"name": "TEST_Anil", "district": "Pune"}).json()
    assert r["location_status"] == "outside" and r["step"] == "outside"
    assert s.patch(f"{API}/farmers/{f['id']}", json={"step": "dashboard"}).status_code == 403
    assert s.get(f"{API}/farmers/{f['id']}/diary").status_code == 403
    r = s.post(f"{API}/farmers/{f['id']}/reset-location").json()
    assert r["step"] == "intro"


# --- recommendations / diary / progress
def test_recommendations(s, active):
    d = s.get(f"{API}/farmers/{active['id']}/recommendations").json()
    assert d["demo"] is True and len(d["items"]) == 5


def test_unknown_crop(s, active):
    assert s.patch(f"{API}/farmers/{active['id']}", json={"selected_crop": "xyz"}).status_code == 422


def test_diary_and_progress(s, active):
    fid = active["id"]
    e = s.post(f"{API}/farmers/{fid}/diary", json={"text": "I ploughed my field today"}).json()
    assert e["activity"] == "land_preparation" and e["stage"] == "land_preparation" and e["crop"] == "maize"
    lst = s.get(f"{API}/farmers/{fid}/diary").json()
    assert any(x["id"] == e["id"] for x in lst)
    p = s.get(f"{API}/farmers/{fid}/progress").json()
    assert p["current"] == "land_preparation" and p["percent"] > 0 and p["next"]


def test_diary_with_explicit_date(s, active):
    # regression: DiaryIn.date annotation shadowed `date` type -> 422 for any date sent by UI
    r = s.post(f"{API}/farmers/{active['id']}/diary", json={"text": "Weeding done", "date": "2025-12-01"})
    assert r.status_code == 200, r.text
    assert r.json()["date"] == "2025-12-01" and r.json()["activity"] == "weeding"


def test_diary_hindi_watering(s, active):
    # 'पहले' contains 'हल' substring -> should NOT classify as land preparation
    e = s.post(f"{API}/farmers/{active['id']}/diary", json={"text": "आज पहले खेत में पानी दिया"}).json()
    assert e["activity"] == "irrigation", e


# --- schemes
def test_scheme_flow(s, active):
    fid = active["id"]
    t = s.post(f"{API}/farmers/{fid}/schemes", json={"scheme_id": "pm_kisan"}).json()
    assert t["status"] == "interested"
    t2 = s.post(f"{API}/farmers/{fid}/schemes", json={"scheme_id": "pm_kisan"}).json()
    assert t2["id"] == t["id"]
    d = s.post(f"{API}/farmers/{fid}/schemes/{t['id']}/interpret", json={"text": "Documents submit kar diye hain."}).json()
    assert d["suggested_status"] == "documents_submitted"
    d = s.post(f"{API}/farmers/{fid}/schemes/{t['id']}/interpret", json={"text": "hello there"}).json()
    assert d["suggested_status"] is None
    u = s.patch(f"{API}/farmers/{fid}/schemes/{t['id']}", json={"status": "documents_submitted"}).json()
    assert u["status"] == "documents_submitted" and len(u["history"]) == 2
    assert s.patch(f"{API}/farmers/{fid}/schemes/{t['id']}", json={"status": "bogus"}).status_code == 422
    assert s.post(f"{API}/farmers/{fid}/schemes", json={"scheme_id": "nope"}).status_code == 404


def test_tts_hindi(s):
    d = s.post(f"{API}/tts", json={"text": "नमस्ते", "language": "hi"}, timeout=40).json()
    assert d["generated"] is True and len(d["audio_base64"]) > 100, {k: v for k, v in d.items() if k != "audio_base64"}


def test_zz_cleanup():
    from pymongo import MongoClient
    from dotenv import dotenv_values
    env = dotenv_values("/app/backend/.env")
    db = MongoClient(env["MONGO_URL"])[env["DB_NAME"]]
    for fid in CREATED:
        db.diary_entries.delete_many({"farmer_id": fid})
        db.scheme_tracks.delete_many({"farmer_id": fid})
        db.farmers.delete_one({"id": fid})
