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

from kisan import content, geo, learn, nlp, recommend, tts  # noqa: E402

client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]

INDEXES: dict[str, list[IndexModel]] = {
    "farmers": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                IndexModel([("phone", ASCENDING)], name="phone", unique=True)],
    "diary_entries": [IndexModel([("farmer_id", ASCENDING), ("date", ASCENDING)], name="farmer_date")],
    "scheme_tracks": [IndexModel([("farmer_id", ASCENDING), ("scheme_id", ASCENDING)], name="farmer_scheme", unique=True)],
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


class SchemeIn(BaseModel):
    scheme_id: str


class StatusIn(BaseModel):
    status: str
    note: Optional[str] = None


class TTSIn(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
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
    schemes = [{**s, "official_link": learn.SCHEME_LINKS.get(s["id"]), "benefits": None} for s in content.SCHEMES]
    return {"crops": content.CROPS, "lifecycle": content.LIFECYCLE, "schemes": schemes,
            "tech": content.TECH, "topics": learn.TOPICS, "statuses": content.SCHEME_STATUSES, "talukas": geo.supported_talukas()}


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


# ---------- diary & progress ----------
@api.get("/farmers/{fid}/diary")
async def list_diary(fid: str):
    await get_active_farmer(fid)
    return await db.diary_entries.find({"farmer_id": fid}, NO_ID).sort([("date", 1), ("created_at", 1)]).to_list(1000)


@api.post("/farmers/{fid}/diary")
async def add_diary(fid: str, body: DiaryIn):
    farmer = await get_active_farmer(fid)
    crop = farmer.get("selected_crop")
    if body.date and body.date > datetime.now(timezone.utc).date():
        raise HTTPException(422, "future_date")
    cls = nlp.classify_activity(body.text)
    entry = {"id": str(uuid.uuid4()), "farmer_id": fid, "text": body.text.strip(), "activity": cls["activity"],
             "stage": cls["stage"], "crop": crop, "date": (body.date or datetime.now(timezone.utc).date()).isoformat(),
             "created_at": now()}
    await db.diary_entries.insert_one(dict(entry))
    return entry


@api.get("/farmers/{fid}/progress")
async def progress(fid: str):
    farmer = await get_active_farmer(fid)
    crop = farmer.get("selected_crop")
    stages = content.CROP_LIFECYCLE.get(crop, content.LIFECYCLE)
    order = [s["id"] for s in stages]
    entries = await db.diary_entries.find({"farmer_id": fid, "crop": crop, "stage": {"$ne": None}}, NO_ID).to_list(1000)
    done = {e["stage"] for e in entries}
    completed = [s for s in order if s in done]
    current = max(completed, key=order.index) if completed else None
    upcoming = [s for s in order if s not in done and (current is None or order.index(s) > order.index(current))]
    return {"crop": crop, "illustrative": True, "stages": order, "completed": completed, "current": current,
            "next": upcoming[0] if upcoming else None, "upcoming": upcoming,
            "percent": round(100 * len(completed) / len(order))}


# ---------- schemes ----------
SCHEME_IDS = {s["id"] for s in content.SCHEMES}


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
