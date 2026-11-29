"""Loaders for verified reference data files in kisan/data/.

MSP values come ONLY from official Government of India CCEA press releases
(pib.gov.in), stored in data/msp.json with a source_url for every value.
Never fabricate a value here; if a crop/season is missing we simply have no data.
"""
import json
from functools import lru_cache
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"

# Marketing seasons in preference order (most recent first) for "last season" lookups.
_SEASON_PREFERENCE = ["kharif_2026", "rabi_2025_26", "kharif_2025", "rabi_2024_25", "kharif_2024"]


@lru_cache(maxsize=1)
def _msp_file() -> dict:
    with open(DATA_DIR / "msp.json", encoding="utf-8") as fh:
        return json.load(fh)


@lru_cache(maxsize=1)
def _schemes_file() -> dict:
    with open(DATA_DIR / "schemes.json", encoding="utf-8") as fh:
        return json.load(fh)


def schemes() -> list[dict]:
    """Return all schemes with steps resolved (default_steps when a scheme has none)."""
    doc = _schemes_file()
    default = doc["default_steps"]
    out = []
    for s in doc["schemes"]:
        s = dict(s)
        s["steps"] = s.get("steps") or default
        out.append(s)
    return out


def scheme_ids() -> set[str]:
    return {s["id"] for s in _schemes_file()["schemes"]}


@lru_cache(maxsize=1)
def _stages_file() -> dict:
    with open(DATA_DIR / "crop_stages.json", encoding="utf-8") as fh:
        return json.load(fh)


def crop_stages(crop: str | None) -> list[dict]:
    """Ordered stage list for a crop, falling back to the generic default."""
    crops = _stages_file()["crops"]
    return crops.get(crop) or crops["default"]


def all_stages() -> list[dict]:
    """Every unique stage definition (for id -> name/tip lookups in the UI)."""
    seen, out = set(), []
    for stages in _stages_file()["crops"].values():
        for s in stages:
            if s["id"] not in seen:
                seen.add(s["id"])
                out.append({"id": s["id"], "name": s["name"], "tip": s["tip"]})
    return out


def msp_for(crop: str) -> dict | None:
    """Return the most recent official MSP record for a crop, or None if we have no data.

    Prefers the default variety (common/medium_staple/hybrid/yellow or no variety).
    """
    if not crop:
        return None
    entries = [e for e in _msp_file()["entries"] if e["crop"] == crop]
    if not entries:
        return None
    default_variety = {"common", "medium_staple", "hybrid", "yellow", None}

    def rank(e: dict) -> tuple:
        season_rank = _SEASON_PREFERENCE.index(e["season_id"]) if e["season_id"] in _SEASON_PREFERENCE else 99
        variety_rank = 0 if e.get("variety") in default_variety else 1
        return (season_rank, variety_rank)

    best = min(entries, key=rank)
    return {
        "crop": best["crop"],
        "variety": best.get("variety"),
        "msp": best["msp"],
        "marketing_season": best["marketing_season"],
        "season_id": best["season_id"],
        "source_url": best["source_url"],
    }
