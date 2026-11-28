"""Kisan Bol iteration 2: /api/content learn topics, videos, scheme groups and links; change-crop diary preservation."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
TOPIC_IDS = ["drip", "soil_testing", "sowing", "organic", "fertiliser", "pest", "water", "equipment"]
CREATED = []


@pytest.fixture(scope="module")
def content():
    r = requests.get(f"{API}/content")
    assert r.status_code == 200
    return r.json()


# --- topics / videos
def test_topics_ids(content):
    assert [t["id"] for t in content["topics"]] == TOPIC_IDS


@pytest.mark.parametrize("lang", ["en", "hi", "mr"])
def test_topic_text_all_langs(content, lang):
    for t in content["topics"]:
        for k in ("title", "summary", "why", "how"):
            assert t[k].get(lang), f"{t['id']}.{k}.{lang} missing"


def test_topic_videos(content):
    for t in content["topics"]:
        assert 2 <= len(t["videos"]) <= 3, t["id"]
        for v in t["videos"]:
            assert v["provider"] == "youtube" and v["thumbnail"] == f"/videos/{v['id']}.jpg"
            assert v["source"] and v["title"] and v["lang"] in ("hi", "mr", "en")


def test_video_thumbnails_served(content):
    for t in content["topics"]:
        for v in t["videos"]:
            r = requests.get(f"{BASE_URL}{v['thumbnail']}")
            assert r.status_code == 200 and r.headers.get("content-type", "").startswith("image"), v["id"]


# --- schemes
def test_scheme_groups_and_links(content):
    levels = {s["level"] for s in content["schemes"]}
    assert {"maharashtra", "central"} <= levels
    links = {s["id"]: s["official_link"] for s in content["schemes"]}
    assert links.get("pmfby") == "https://pmfby.gov.in"
    assert links.get("mh_mechanisation") == "https://mahadbt.maharashtra.gov.in"
    assert all(v is None for k, v in links.items() if k not in ("pmfby", "mh_mechanisation"))
    assert all(s["benefits"] is None for s in content["schemes"])
    assert "pm_kisan" in links


# --- change crop keeps diary
def test_change_crop_preserves_diary():
    s = requests.Session()
    f = s.post(f"{API}/farmers/session", json={"phone": "9000000081", "language": "mr"}).json()["farmer"]
    CREATED.append(f["id"])
    fid = f["id"]
    assert s.patch(f"{API}/farmers/{fid}", json={"name": "TEST_Learn", "village": "Ozar", "taluka": "Niphad",
                                                 "district": "Nashik"}).json()["location_status"] == "supported"
    assert s.patch(f"{API}/farmers/{fid}", json={"step": "dashboard", "selected_crop": "maize"}).status_code == 200
    e1 = s.post(f"{API}/farmers/{fid}/diary", json={"text": "I ploughed my field"}).json()
    assert s.patch(f"{API}/farmers/{fid}", json={"selected_crop": "soybean"}).json()["selected_crop"] == "soybean"
    e2 = s.post(f"{API}/farmers/{fid}/diary", json={"text": "Weeding done"}).json()
    lst = s.get(f"{API}/farmers/{fid}/diary").json()
    crops = {x["id"]: x["crop"] for x in lst}
    assert crops[e1["id"]] == "maize" and crops[e2["id"]] == "soybean"
    assert s.get(f"{API}/farmers/{fid}/progress").json()["crop"] == "soybean"


def test_zz_cleanup():
    from pymongo import MongoClient
    from dotenv import dotenv_values
    env = dotenv_values("/app/backend/.env")
    db = MongoClient(env["MONGO_URL"])[env["DB_NAME"]]
    for fid in CREATED:
        db.diary_entries.delete_many({"farmer_id": fid})
        db.scheme_tracks.delete_many({"farmer_id": fid})
        db.farmers.delete_one({"id": fid})
