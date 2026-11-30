import asyncio
import logging
import os
import re
import uuid
from contextlib import suppress
from datetime import datetime, timezone, date
from datetime import date as DateType
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from pymongo import ASCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from kisan import content, data, eligibility, geo, learn, nlp, recommend, tts, weather, diagnosis  # noqa: E402

# Defaults let the app boot with no .env (e.g. `docker compose up`); real values always win.
client = AsyncIOMotorClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
db = client[os.environ.get("DB_NAME", "kisan_bol")]

INDEXES: dict[str, list[IndexModel]] = {
    "farmers": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                IndexModel([("phone", ASCENDING)], name="phone", unique=True)],
    "diary_entries": [IndexModel([("farmer_id", ASCENDING), ("date", ASCENDING)], name="farmer_date")],
    "scheme_tracks": [IndexModel([("farmer_id", ASCENDING), ("scheme_id", ASCENDING)], name="farmer_scheme", unique=True)],
    "diagnoses": [IndexModel([("farmer_id", ASCENDING), ("created_at", ASCENDING)], name="farmer_created")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s): %s", collection, exc)


app = FastAPI()
api = APIRouter(prefix="/api")
Lang = Literal["en", "hi", "mr"]
NO_ID = {"_id": 0}


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- models ----------
class SessionIn(BaseModel):
    phone: str
    language: Lang


class FarmerUpdate(BaseModel):
    language: Optional[Lang] = None
    name: Optional[str] = None
    village: Optional[str] = None
    taluka: Optional[str] = None
    district: Optional[str] = None
    land: Optional[dict] = None
    crops: Optional[dict] = None
    irrigation: Optional[dict] = None
    sowing: Optional[dict] = None
    budget: Optional[float] = Field(default=None, gt=0)
    other_details: Optional[str] = None
    selected_crop: Optional[str] = None
    step: Optional[Literal["intro", "farm", "crop", "dashboard"]] = None


class TextIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class FieldIn(BaseModel):
    field: str
    text: str = Field(min_length=1, max_length=2000)
    context: dict = {}


class LocationIn(BaseModel):
    taluka: Optional[str] = None
    district: Optional[str] = None


class DiaryIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    date: Optional[DateType] = None
    as_note: bool = False                       # save without advancing a stage (options "No" / "Something else")
    backfill: list[str] = Field(default_factory=list)  # earlier stage ids to log as done (option "Yes")


class SchemeIn(BaseModel):
    scheme_id: str


class StatusIn(BaseModel):
    status: str
    note: Optional[str] = None


class LastSeasonIn(BaseModel):
    crops: list[str] = Field(default_factory=list)          # crop ids
    crops_raw: Optional[str] = None                          # free text as spoken
    problems: list[str] = Field(default_factory=list)        # keys from content.LAST_SEASON_PROBLEMS
    problems_other: Optional[str] = None
    harvest_quintals: Optional[float] = Field(default=None, ge=0)
    sell_price_per_quintal: Optional[float] = Field(default=None, ge=0)
    buyer_type: Optional[str] = None                         # key from content.LAST_SEASON_BUYERS
    buyer_name: Optional[str] = None
    payment_status: Optional[str] = None                     # key from content.LAST_SEASON_PAYMENT
    completed: bool = True


class EligibilityIn(BaseModel):
    land_tenure: Optional[str] = None            # own | lease | sharecrop
    land_acres: Optional[float] = Field(default=None, ge=0)
    state: Optional[str] = None
    district: Optional[str] = None
    land_record_in_name: Optional[bool] = None
    aadhaar_bank_linked: Optional[bool] = None
    has_kcc: Optional[bool] = None
    crop_insured: Optional[bool] = None
    family_excluded: Optional[bool] = None       # any IT payer / govt employee / pensioner in family
    irrigation_source: Optional[str] = None
    social_category: Optional[str] = None        # general|obc|sc|st|prefer_not


class TTSIn(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    language: Lang


IMAGE_RE = re.compile(r"^data:image/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$")


class DiagnosisIn(BaseModel):
    image: str = Field(max_length=3_000_000)            # compressed data URL (client resizes to ~1280px)
    thumb: Optional[str] = Field(default=None, max_length=200_000)
    category: Literal["crop_leaf", "soil", "insect", "not_sure"]
    question: Optional[str] = Field(default=None, max_length=1000)
    language: Lang


# ---------- helpers ----------
async def get_farmer(fid: str) -> dict:
    f = await db.farmers.find_one({"id": fid}, NO_ID)
    if not f:
        raise HTTPException(404, "Farmer not found")
    return f


async def get_active_farmer(fid: str) -> dict:
    f = await get_farmer(fid)
    if f.get("location_status") != "supported":
        raise HTTPException(403, "Kisan Bol is currently available only in supported districts")
    return f


# ---------- content ----------
@api.get("/")
async def root():
    return {"app": "Kisan Bol"}


@api.get("/content")
async def get_content():
    schemes = []
    for s in data.schemes():
        schemes.append({**s,
                        "desc": s["benefit"], "benefits": s["benefit"], "eligibility": s["eligibility_summary"],
                        "process": s["apply"]["offline"], "official_link": s["apply"]["website"], "deadline": None})
    return {"crops": content.CROPS, "lifecycle": data.all_stages(), "schemes": schemes,
            "tech": content.TECH, "topics": learn.TOPICS, "statuses": content.SCHEME_STATUSES, "talukas": geo.supported_talukas(),
            "last_season_options": {"problems": content.LAST_SEASON_PROBLEMS, "buyers": content.LAST_SEASON_BUYERS,
                                    "payment": content.LAST_SEASON_PAYMENT}}


# ---------- farmer ----------
@api.post("/farmers/session")
async def session(body: SessionIn):
    phone = re.sub(r"\D", "", body.phone)[-10:]
    if not re.fullmatch(r"[6-9]\d{9}", phone):
        raise HTTPException(422, "invalid_phone")
    existing = await db.farmers.find_one({"phone": phone}, NO_ID)
    if existing:
        return {"farmer": existing, "existing": True}
    farmer = {"id": str(uuid.uuid4()), "phone": phone, "language": body.language, "step": "intro",
              "location_status": None, "created_at": now(), "updated_at": now()}
    await db.farmers.insert_one(dict(farmer))
    return {"farmer": farmer, "existing": False}


@api.get("/farmers/{fid}")
async def read_farmer(fid: str):
    return await get_farmer(fid)


@api.patch("/farmers/{fid}")
async def update_farmer(fid: str, body: FarmerUpdate):
    farmer = await get_farmer(fid)
    data = body.model_dump(exclude_none=True)
    if "selected_crop" in data and data["selected_crop"] not in content.CROPS:
        raise HTTPException(422, "unknown_crop")
    if "taluka" in data or "district" in data:
        loc = geo.validate_fields(data.get("taluka", farmer.get("taluka")), data.get("district", farmer.get("district")))
        data["location_status"] = loc["status"]
        if loc["status"] == "supported":
            data["district"], data["state"] = loc["district"], loc["state"]
            if loc.get("taluka"):
                data["taluka"] = loc["taluka"]
        elif loc["status"] == "outside":
            data["step"] = "outside"
            data["state"] = loc.get("state")
    status = data.get("location_status", farmer.get("location_status"))
    if data.get("step") in ("farm", "crop", "dashboard") and status != "supported":
        raise HTTPException(403, "location_not_supported")
    data["updated_at"] = now()
    await db.farmers.update_one({"id": fid}, {"$set": data})
    return await get_farmer(fid)


@api.post("/farmers/{fid}/reset-location")
async def reset_location(fid: str):
    await get_farmer(fid)
    await db.farmers.update_one({"id": fid}, {"$set": {"step": "intro", "location_status": None, "updated_at": now()}})
    return await get_farmer(fid)


# ---------- interpretation (demo) ----------
@api.post("/parse/intro")
async def parse_intro(body: TextIn):
    return nlp.parse_intro(body.text)


@api.post("/parse/field")
async def parse_field(body: FieldIn):
    return nlp.parse_field(body.field, body.text, body.context)


@api.post("/location/validate")
async def validate_location(body: LocationIn):
    return geo.validate_fields(body.taluka, body.district)


# ---------- recommendations ----------
@api.get("/farmers/{fid}/recommendations")
async def recommendations(fid: str):
    farmer = await get_active_farmer(fid)
    return {"demo": True, "items": recommend.recommend(farmer)}


# ---------- last season ----------
def _last_season_summary(record: dict) -> dict:
    """Attach official MSP comparison per crop. Never guesses: missing => has_msp False."""
    price = record.get("sell_price_per_quintal")
    comparisons = []
    for crop in record.get("crops") or []:
        msp = data.msp_for(crop)
        comparisons.append({
            "crop": crop,
            "has_msp": msp is not None,
            "msp": (msp or {}).get("msp"),
            "marketing_season": (msp or {}).get("marketing_season"),
            "source_url": (msp or {}).get("source_url"),
            "sold_price": price,
            # gap only meaningful when we have both an official MSP and a sell price
            "gap": (round(price - msp["msp"]) if (msp and price) else None),
        })
    return {"record": record, "msp": comparisons}


@api.get("/farmers/{fid}/last-season")
async def get_last_season(fid: str):
    farmer = await get_active_farmer(fid)
    record = farmer.get("last_season")
    if not record:
        return {"record": None, "msp": []}
    return _last_season_summary(record)


@api.put("/farmers/{fid}/last-season")
async def save_last_season(fid: str, body: LastSeasonIn):
    await get_active_farmer(fid)
    data_in = body.model_dump()
    data_in["crops"] = [c for c in data_in["crops"] if c in content.CROPS or c in nlp.CROP_WORDS]
    data_in["problems"] = [p for p in data_in["problems"] if p in content.LAST_SEASON_PROBLEMS]
    if data_in.get("buyer_type") and data_in["buyer_type"] not in content.LAST_SEASON_BUYERS:
        raise HTTPException(422, "unknown_buyer")
    if data_in.get("payment_status") and data_in["payment_status"] not in content.LAST_SEASON_PAYMENT:
        raise HTTPException(422, "unknown_payment_status")
    data_in["updated_at"] = now()
    await db.farmers.update_one({"id": fid}, {"$set": {"last_season": data_in, "updated_at": now()}})
    return _last_season_summary(data_in)



# ---------- diary & progress ----------
@api.get("/farmers/{fid}/diary")
async def list_diary(fid: str):
    await get_active_farmer(fid)
    return await db.diary_entries.find({"farmer_id": fid}, NO_ID).sort([("date", 1), ("created_at", 1)]).to_list(1000)


@api.post("/farmers/{fid}/diary")
async def add_diary(fid: str, body: DiaryIn):
    farmer = await get_active_farmer(fid)
    crop = farmer.get("selected_crop")
    entry_date = (body.date or datetime.now(timezone.utc).date())
    if entry_date > datetime.now(timezone.utc).date():
        raise HTTPException(422, "future_date")
    date_str = entry_date.isoformat()

    stages = data.crop_stages(crop)
    by_id = {s["id"]: s for s in stages}
    order = [s["id"] for s in stages]

    cls = nlp.classify_activity(body.text)
    stage = None if body.as_note else cls["stage"]

    # option "Yes": backfill the earlier stages the farmer confirms are already done
    logged = {e["stage"] async for e in db.diary_entries.find({"farmer_id": fid, "crop": crop, "stage": {"$ne": None}}, {"stage": 1})}
    for sid in body.backfill:
        if sid in by_id and sid not in logged:
            bf = {"id": str(uuid.uuid4()), "farmer_id": fid, "text": "", "activity": "other", "stage": sid,
                  "crop": crop, "date": date_str, "created_at": now(), "backfilled": True}
            await db.diary_entries.insert_one(dict(bf))
            logged.add(sid)

    # stage-order validation: a later stage logged before an earlier CORE stage needs confirmation
    if stage and not body.backfill:
        idx = order.index(stage)
        missing = [s for s in stages if s["core"] and order.index(s["id"]) < idx and s["id"] not in logged]
        if missing:
            return {"status": "needs_confirmation", "target": {"id": stage, "name": by_id[stage]["name"]},
                    "missing": [{"id": m["id"], "name": m["name"]} for m in missing],
                    "flexible": by_id[stage].get("flexible", False)}

    entry = {"id": str(uuid.uuid4()), "farmer_id": fid, "text": body.text.strip(), "activity": cls["activity"],
             "stage": stage, "crop": crop, "date": date_str, "created_at": now()}
    await db.diary_entries.insert_one(dict(entry))
    return {"status": "saved", "entry": entry}


@api.get("/farmers/{fid}/progress")
async def progress(fid: str):
    farmer = await get_active_farmer(fid)
    return await _progress(fid, farmer)


async def _progress(fid: str, farmer: dict) -> dict:
    crop = farmer.get("selected_crop")
    order = [s["id"] for s in data.crop_stages(crop)]
    entries = await db.diary_entries.find({"farmer_id": fid, "crop": crop, "stage": {"$ne": None}}, NO_ID).to_list(1000)
    done = {e["stage"] for e in entries}
    completed = [s for s in order if s in done]
    current = max(completed, key=order.index) if completed else None
    cur_idx = order.index(current) if current else -1
    upcoming = [s for i, s in enumerate(order) if i > cur_idx and s not in done]
    return {"crop": crop, "illustrative": True, "stages": order, "completed": completed, "current": current,
            "next": upcoming[0] if upcoming else None, "upcoming": upcoming,
            "percent": round(100 * len(completed) / len(order))}


# ---------- weather (demo provider; see kisan/weather.py to plug in IMD) ----------
@api.get("/farmers/{fid}/weather")
async def farmer_weather(fid: str):
    farmer = await get_active_farmer(fid)
    location = {k: farmer.get(k) for k in ("village", "taluka", "district", "state")}
    forecast = weather.get_forecast(location)
    current = (await _progress(fid, farmer))["current"]
    return {"forecast": forecast, "alert": weather.rain_alert(forecast, current)}


# ---------- schemes ----------
SCHEME_IDS = data.scheme_ids()


@api.get("/farmers/{fid}/schemes")
async def list_tracks(fid: str):
    await get_active_farmer(fid)
    return await db.scheme_tracks.find({"farmer_id": fid}, NO_ID).sort("created_at", 1).to_list(100)


@api.post("/farmers/{fid}/schemes")
async def add_track(fid: str, body: SchemeIn):
    await get_active_farmer(fid)
    if body.scheme_id not in SCHEME_IDS:
        raise HTTPException(404, "unknown_scheme")
    existing = await db.scheme_tracks.find_one({"farmer_id": fid, "scheme_id": body.scheme_id}, NO_ID)
    if existing:
        return existing
    track = {"id": str(uuid.uuid4()), "farmer_id": fid, "scheme_id": body.scheme_id, "status": "interested",
             "history": [{"status": "interested", "note": None, "at": now()}], "created_at": now()}
    await db.scheme_tracks.insert_one(dict(track))
    return track


@api.post("/farmers/{fid}/schemes/{tid}/interpret")
async def interpret_track(fid: str, tid: str, body: TextIn):
    await get_active_farmer(fid)
    if not await db.scheme_tracks.find_one({"id": tid, "farmer_id": fid}, {"_id": 1}):
        raise HTTPException(404, "track_not_found")
    return {"suggested_status": nlp.interpret_scheme_update(body.text), "demo": True}


@api.patch("/farmers/{fid}/schemes/{tid}")
async def update_track(fid: str, tid: str, body: StatusIn):
    await get_active_farmer(fid)
    if body.status not in content.SCHEME_STATUSES:
        raise HTTPException(422, "unknown_status")
    res = await db.scheme_tracks.update_one(
        {"id": tid, "farmer_id": fid},
        {"$set": {"status": body.status}, "$push": {"history": {"status": body.status, "note": body.note, "at": now()}}})
    if not res.matched_count:
        raise HTTPException(404, "track_not_found")
    return await db.scheme_tracks.find_one({"id": tid}, NO_ID)


# ---------- scheme eligibility ----------
@api.get("/farmers/{fid}/eligibility")
async def get_eligibility(fid: str):
    farmer = await get_active_farmer(fid)
    profile = farmer.get("eligibility")
    return {"profile": profile, "groups": eligibility.evaluate_all(profile) if profile else None}


@api.post("/farmers/{fid}/eligibility")
async def run_eligibility(fid: str, body: EligibilityIn):
    await get_active_farmer(fid)
    profile = body.model_dump()
    await db.farmers.update_one({"id": fid}, {"$set": {"eligibility": profile, "updated_at": now()}})
    return {"profile": profile, "groups": eligibility.evaluate_all(profile)}


# ---------- Help & Contacts ----------
@api.get("/status")
async def feature_status():
    """Which optional integrations are configured. Missing keys => demo/off, never a crash."""
    return {"tts": {"configured": bool(os.environ.get("SARVAM_API_KEY")), "key": "SARVAM_API_KEY"},
            "weather": {"provider": os.environ.get("WEATHER_PROVIDER", "demo")},
            "diagnosis": {"provider": os.environ.get("DIAGNOSIS_PROVIDER", "demo")}}


@api.get("/contacts")
async def list_contacts(district: Optional[str] = None):
    return data.contacts(district)


# ---------- photo diagnosis (demo provider; see kisan/diagnosis.py to plug in a vision model) ----------
LIST_FIELDS = {"_id": 0, "image": 0}


def _with_contacts(doc: dict, district: str | None) -> dict:
    doc["contacts"] = data.contacts(district, doc["result"].get("contacts") or [])
    return doc


@api.post("/farmers/{fid}/diagnoses")
async def create_diagnosis(fid: str, body: DiagnosisIn):
    farmer = await get_active_farmer(fid)
    if not IMAGE_RE.match(body.image) or (body.thumb and not IMAGE_RE.match(body.thumb)):
        raise HTTPException(422, "invalid_image")
    crop = farmer.get("selected_crop")
    stage = (await _progress(fid, farmer))["current"]
    question = (body.question or "").strip() or None
    result = diagnosis.analyze_image(body.image, body.category, crop, stage, question, body.language)
    doc = {"id": str(uuid.uuid4()), "farmer_id": fid, "image": body.image, "thumb": body.thumb or body.image,
           "category": body.category, "question": question, "crop": crop, "stage": stage,
           "language": body.language, "result": result, "diary_entry_id": None, "created_at": now()}
    await db.diagnoses.insert_one(dict(doc))
    return _with_contacts(doc, farmer.get("district"))


@api.get("/farmers/{fid}/diagnoses")
async def list_diagnoses(fid: str):
    await get_active_farmer(fid)
    return await db.diagnoses.find({"farmer_id": fid}, LIST_FIELDS).sort("created_at", -1).to_list(200)


@api.get("/farmers/{fid}/diagnoses/{did}")
async def read_diagnosis(fid: str, did: str):
    farmer = await get_active_farmer(fid)
    doc = await db.diagnoses.find_one({"id": did, "farmer_id": fid}, NO_ID)
    if not doc:
        raise HTTPException(404, "diagnosis_not_found")
    return _with_contacts(doc, farmer.get("district"))


@api.post("/farmers/{fid}/diagnoses/{did}/diary")
async def diagnosis_to_diary(fid: str, did: str):
    farmer = await get_active_farmer(fid)
    doc = await db.diagnoses.find_one({"id": did, "farmer_id": fid}, NO_ID)
    if not doc:
        raise HTTPException(404, "diagnosis_not_found")
    if doc.get("diary_entry_id"):  # idempotent
        entry = await db.diary_entries.find_one({"id": doc["diary_entry_id"]}, NO_ID)
        if entry:
            return {"status": "exists", "entry": entry}
    note = doc["result"].get("diary_note") or {}
    lang = farmer.get("language") or doc.get("language") or "en"
    entry = {"id": str(uuid.uuid4()), "farmer_id": fid, "text": note.get(lang) or note.get("en") or "Photo checked",
             "activity": "photo_check", "stage": None, "crop": farmer.get("selected_crop"),
             "date": datetime.now(timezone.utc).date().isoformat(), "created_at": now(), "diagnosis_id": did}
    await db.diary_entries.insert_one(dict(entry))
    await db.diagnoses.update_one({"id": did}, {"$set": {"diary_entry_id": entry["id"]}})
    return {"status": "saved", "entry": entry}


# ---------- TTS ----------
@api.post("/tts")
async def text_to_speech(body: TTSIn):
    return await tts.synthesize(body.text, body.language)


app.include_router(api)
app.add_middleware(CORSMiddleware, allow_credentials=True,
                   allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
                   allow_methods=["*"], allow_headers=["*"])
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
