"""Photo diagnosis service layer.

Public interface (the UI depends only on the result shape):
    analyze_image(image, category, crop, stage, question, language) -> Result dict

Plugging in a real vision model later:
    1. Write a provider class with `name`, `is_demo = False` and
       `analyze(image, category, crop, stage, question, language) -> Result`.
    2. Register it in PROVIDERS and set DIAGNOSIS_PROVIDER=<name> in backend/.env.
    Rules every provider must follow: never return chemical names/doses; return status "unsure"
    for blurry / unclear photos; reference contacts by id from data/contacts.json only.

Result shape:
    {"is_demo": bool, "source": str, "status": "ok" | "unsure",
     "issue": {en,hi,mr} | None, "confidence": "low"|"medium"|"high" | None,
     "why": [{en,hi,mr}], "do_now": [{en,hi,mr, weather_link?}], "avoid": [{en,hi,mr}],
     "contacts": [contact ids], "diary_note": {en,hi,mr}}
"""
import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Protocol

CATEGORIES = ("crop_leaf", "soil", "insect", "not_sure")
_DEMO_FILE = Path(__file__).parent / "data" / "diagnosis_demo.json"


class DiagnosisProvider(Protocol):
    name: str
    is_demo: bool

    def analyze(self, image: str, category: str, crop: str | None, stage: str | None,
                question: str | None, language: str) -> dict: ...


@lru_cache(maxsize=1)
def _demo() -> dict:
    with open(_DEMO_FILE, encoding="utf-8") as fh:
        doc = json.load(fh)
    doc.pop("_note", None)
    return doc


class MockDiagnosisProvider:
    """DEMO ONLY. Returns the same sample result for any photo. The image is NOT analysed."""
    name = "demo"
    is_demo = True

    def analyze(self, image, category, crop, stage, question, language) -> dict:
        return json.loads(json.dumps(_demo()))  # deep copy


PROVIDERS: dict[str, DiagnosisProvider] = {"demo": MockDiagnosisProvider()}


def _provider() -> DiagnosisProvider:
    return PROVIDERS.get(os.environ.get("DIAGNOSIS_PROVIDER", "demo"), PROVIDERS["demo"])


def analyze_image(image: str, category: str, crop: str | None, stage: str | None,
                  question: str | None, language: str) -> dict:
    p = _provider()
    result = p.analyze(image, category, crop, stage, question, language)
    result.update({"is_demo": p.is_demo, "source": p.name})
    return result
