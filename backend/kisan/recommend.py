"""Demo rule-based crop recommendation. Replace with a verified agronomic model later."""
from .content import CROPS

WATER_SOURCES = {"drip", "sprinkler", "borewell", "well", "canal", "farm_pond", "river"}


def _acres(farmer: dict) -> float | None:
    land = farmer.get("land") or {}
    v = land.get("value")
    if not v:
        return None
    return v if land.get("unit") == "acres" else v * 2.471


def recommend(farmer: dict) -> list[dict]:
    irrigation = set((farmer.get("irrigation") or {}).get("types") or [])
    season = (farmer.get("sowing") or {}).get("season")
    grown = set((farmer.get("crops") or {}).get("crops") or [])
    acres = _acres(farmer)
    budget = farmer.get("budget")
    per_acre = budget / acres if budget and acres else None
    has_water = bool(irrigation & WATER_SOURCES)

    out = []
    for cid, c in CROPS.items():
        score, reasons = 2, []
        if season:
            if season in c["seasons"]:
                score += 1
                reasons.append(f"season_match_{season}")
            else:
                score -= 2
                reasons.append(f"season_mismatch_{season}")
        if c["water"] == "low":
            score += 1 if not has_water else 0
            reasons.append("low_water")
        elif not has_water:
            score -= 1
            reasons.append("needs_water")
        else:
            score += 1
            reasons.append("water_available")
        if per_acre is not None:
            if c["inputs"] == "high" and per_acre < 20000:
                score -= 1
                reasons.append("higher_inputs")
            elif c["inputs"] == "low":
                score += 1
                reasons.append("low_inputs")
        if cid in grown:
            score += 1
            reasons.append("already_grown")
        fit = "good" if score >= 4 else "possible" if score >= 2 else "careful"
        out.append({"id": cid, "fit": fit, "score": score, "reasons": reasons})
    out.sort(key=lambda r: -r["score"])
    return out
