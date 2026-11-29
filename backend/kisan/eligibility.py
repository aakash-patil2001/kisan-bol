"""Data-driven scheme eligibility engine.

Each scheme in data/schemes.json has a list of rules. A rule states a REQUIRED
condition on the farmer profile. Evaluation per scheme:
  - if a disqualifying ("exclude") rule fails  -> not_eligible
  - else if any rule is unknown or a "confirm" rule fails -> maybe (confirm with office)
  - else -> eligible
Reasons are returned as trilingual dicts straight from the rule data.
Final eligibility is always decided by the government department.
"""
from . import data

PROFILE_FIELDS = [
    "land_tenure", "land_acres", "state", "district", "land_record_in_name",
    "aadhaar_bank_linked", "has_kcc", "crop_insured", "family_excluded",
    "irrigation_source", "social_category",
]

_UNKNOWN = object()


def _compare(val, op: str, target) -> bool:
    if op == "truthy":
        return bool(val)
    if op == "falsy":
        return not bool(val)
    if op == "eq":
        return val == target
    if op == "ne":
        return val != target
    if op == "in":
        return val in (target or [])
    if op == "nin":
        return val not in (target or [])
    if op in ("gte", "lte"):
        try:
            num = float(val)
        except (TypeError, ValueError):
            return False
        return num >= target if op == "gte" else num <= target
    return False


def _is_unknown(val, op: str) -> bool:
    # truthy/falsy treat missing as a definite False/True, except None which is unknown
    if val is None or val == "" or val == []:
        return op not in ("falsy",)  # falsy of missing is satisfiable (no member excluded)
    return False


def evaluate_scheme(scheme: dict, profile: dict) -> dict:
    exclude, confirm = [], []
    for r in scheme.get("rules", []):
        val = profile.get(r["field"])
        if _is_unknown(val, r["op"]):
            confirm.append(r["reason"])
            continue
        if _compare(val, r["op"], r.get("value")):
            continue
        (exclude if r.get("fail") == "exclude" else confirm).append(r["reason"])
    if exclude:
        return {"group": "not_eligible", "reasons": exclude}
    if confirm:
        return {"group": "maybe", "reasons": confirm}
    return {"group": "eligible", "reasons": []}


def evaluate_all(profile: dict) -> dict:
    groups = {"eligible": [], "maybe": [], "not_eligible": []}
    for scheme in data.schemes():
        res = evaluate_scheme(scheme, profile)
        groups[res["group"]].append({"scheme": scheme, "reasons": res["reasons"]})
    return groups
