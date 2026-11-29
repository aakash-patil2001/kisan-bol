"""Demo interpretation layer: deterministic rules standing in for a future LLM provider.
Replace functions here (same signatures) to plug in a real model."""
import re
from . import geo

_DEV = "\u0900-\u097F"
_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

STOP = {"from", "a", "an", "the", "farmer", "living", "in", "at", "near", "here", "and", "is", "called", "named",
        "मैं", "मी", "एक", "किसान", "शेतकरी", "मेरा", "माझं", "माझे", "हमारा", "आमचं", "आमचे", "मेरे", "माझ्या",
        "से", "का", "की", "के", "है", "आहे", "hai", "hoon", "hu", "aahe", "ahe", "he", "पास", "जवळ", "near", "my", "our", "small", "छोटे", "छोटा", "लहान"}


def _norm(text: str) -> str:
    return (text or "").translate(_DIGITS).strip()


def _clean_word(w: str | None) -> str | None:
    if not w:
        return None
    w = w.strip(" .,!?।-")
    if not w or w.lower() in STOP:
        return None
    if geo.resolve_location(w)["status"] != "unknown":
        return None
    return w[0].upper() + w[1:] if w[0].isascii() else w


def extract_name(text: str) -> str | None:
    t = _norm(text)
    patterns = [
        r"(?:my name is|name is|i am|i'm|this is|myself|mera naam|mera nam|maza nav|majha nav|maz nav|maaz naav)\s+([A-Za-z][A-Za-z.]+(?:\s+[A-Z][a-z]+)?)",
        rf"(?:मेरा नाम|माझं नाव|माझे नाव|माझ नाव|नाव|नाम)\s+([A-Za-z][A-Za-z.]+)",
        rf"(?:मेरा नाम|नाम)\s+([{_DEV}]+(?:\s+[{_DEV}]+)?)\s+(?:है|हैं)",
        rf"(?:मेरा नाम|माझं नाव|माझे नाव|माझ नाव|माझं नाव|नाव)\s+([{_DEV}]+)",
        rf"(?:मैं|मी)\s+([{_DEV}]+)",
    ]
    for p in patterns:
        m = re.search(p, t, re.IGNORECASE)
        if m:
            parts = [_clean_word(x) for x in m.group(1).split()]
            parts = [x for x in parts if x and x not in {"है", "हूँ", "हूं", "आहे"}]
            if parts:
                return " ".join(parts)
    return None


def extract_village(text: str) -> str | None:
    t = _norm(text)
    patterns = [
        r"village\s+(?:called|named|of|is)?\s*([A-Za-z][A-Za-z\-]+)",
        r"([A-Za-z][A-Za-z\-]+)\s+village",
        r"(?:gaon|gav|gaav)\s+([A-Za-z][A-Za-z\-]+)",
        rf"([{_DEV}]+)\s+(?:गाँव|गांव|गाव|गावात|गावचा|गावाचा|गावी)",
        rf"(?<![{_DEV}])(?:गाँव|गांव|गाव|गावाचं नाव|गाँव का नाम)\s+([{_DEV}]+)",
    ]
    for p in patterns:
        for m in re.finditer(p, t, re.IGNORECASE):
            w = _clean_word(m.group(1))
            if w and not w.startswith(("गाव", "गाँव", "गांव")) and w.lower() not in {"near", "nearby", "जवळ", "पास", "में", "मध्ये", "का", "नाम", "नाव"}:
                return w
    return None


def parse_intro(text: str) -> dict:
    loc = geo.resolve_location(text)
    village = extract_village(text) or (loc.get("town") if loc["status"] == "supported" else None)
    return {
        "name": extract_name(text),
        "village": village,
        "taluka": loc.get("taluka"),
        "district": loc.get("district"),
        "state": loc.get("state"),
        "location_status": loc["status"],
    }


def _first_words(text: str, n: int = 3) -> str | None:
    words = [w.strip(" .,!?।") for w in _norm(text).split()]
    words = [w for w in words if w]
    if not words:
        return None
    out = " ".join(words[:n])
    return out[0].upper() + out[1:] if out[0].isascii() else out


NUM = r"(\d+(?:[.,]\d+)?)"


def _num(s: str) -> float:
    return float(s.replace(",", ""))


def parse_land(text: str) -> dict:
    t = _norm(text).lower()
    m = re.search(NUM, t.replace(",", ""))
    unit = None
    if re.search(r"hect|\bha\b|हेक्टेयर|हेक्टर|हेक्टे", t):
        unit = "hectares"
    elif re.search(r"acre|acer|ekar|एकड़|एकड|एकर", t):
        unit = "acres"
    guntha = re.search(r"guntha|gunta|गुंठा|गुंठे", t) is not None
    if not m:
        if re.search(r"half|आधा|अर्धा", t):
            value = 0.5
        else:
            return {"issue": "no_number", "unit": unit}
    else:
        value = _num(m.group(1))
    if value <= 0:
        return {"issue": "non_positive", "value": value, "unit": unit}
    if guntha and not unit:
        return {"issue": "guntha", "value": value, "unit": None}
    if not unit:
        return {"issue": "missing_unit", "value": value, "unit": None}
    acres = value if unit == "acres" else value * 2.471
    if acres < 0.1:
        return {"issue": "very_small", "value": value, "unit": unit}
    if acres > 200:
        return {"issue": "very_large", "value": value, "unit": unit}
    return {"issue": None, "value": value, "unit": unit}


def parse_budget(text: str, land_acres: float | None = None) -> dict:
    t = _norm(text).lower().replace("₹", " ").replace("rs.", " ").replace("rs", " ").replace("rupees", " ")
    t = t.replace("रुपये", " ").replace("रुपए", " ").replace("रुपया", " ")
    m = re.search(r"(\d[\d,]*(?:\.\d+)?)\s*([a-z\u0900-\u097F]*)", t)
    if not m:
        return {"issue": "no_number"}
    n = _num(m.group(1))
    word = m.group(2)
    mult = 1
    if re.match(r"(crore|cr|करोड़|करोड|कोटी)", word):
        mult = 10_000_000
    elif re.match(r"(lakh|lac|lakhs|l$|लाख)", word):
        mult = 100_000
    elif re.match(r"(thousand|hazar|hajar|k$|हजार|हज़ार)", word):
        mult = 1000
    amount = n * mult
    if amount <= 0:
        return {"issue": "non_positive", "amount": amount}
    if amount < 1000:
        opts = [int(amount * 1000), int(amount * 10_000), int(amount * 100_000)]
        return {"issue": "suspicious_low", "amount": amount, "options": opts}
    per_acre_high = land_acres and land_acres > 0 and amount / land_acres > 1_000_000
    if amount >= 10_000_000 or per_acre_high:
        return {"issue": "suspicious_high", "amount": amount, "options": [100_000, 1_000_000, 5_000_000]}
    return {"issue": None, "amount": amount}


CROP_WORDS = {
    "jowar": ["jowar", "jwari", "sorghum", "ज्वार", "ज्वारी"],
    "bajra": ["bajra", "bajri", "pearl millet", "बाजरा", "बाजरी"],
    "soybean": ["soybean", "soya", "soyabean", "सोयाबीन"],
    "maize": ["maize", "corn", "makka", "maka", "मक्का", "मका"],
    "cotton": ["cotton", "kapas", "kapus", "कपास", "कापूस"],
    "onion": ["onion", "kanda", "pyaz", "प्याज", "कांदा"],
    "grapes": ["grape", "draksha", "अंगूर", "द्राक्ष"],
    "tomato": ["tomato", "टमाटर", "टोमॅटो", "टोमॅटो"],
    "wheat": ["wheat", "gehu", "गेहूं", "गेहूँ", "गहू"],
    "sugarcane": ["sugarcane", "ganna", "us", "गन्ना", "ऊस"],
    "gram": ["gram", "chana", "harbhara", "चना", "हरभरा"],
    "pomegranate": ["pomegranate", "anar", "dalimb", "अनार", "डाळिंब"],
    "rice": ["rice", "paddy", "dhan", "धान", "चावल", "भात"],
}


def _match_any(t: str, words: list[str]) -> bool:
    for w in words:
        if re.search(f"[{_DEV}]", w):
            if re.search(f"(?<![{_DEV}]){re.escape(w)}", t):
                return True
        elif re.search(rf"(?<![a-z]){re.escape(w)}" + (r"(?![a-z])" if len(w) <= 4 else ""), t):
            return True
    return False


def parse_crops(text: str) -> dict:
    t = _norm(text).lower()
    found = [c for c, words in CROP_WORDS.items() if _match_any(t, words)]
    none = re.search(r"\bnone\b|nothing|no crop|abhi nahi|कुछ नहीं|काही नाही|नहीं|नाही", t) is not None
    if not found and not none:
        return {"issue": "none_detected", "crops": [], "raw": text.strip()}
    return {"issue": None, "crops": found, "raw": text.strip()}


IRRIGATION_WORDS = {
    "drip": ["drip", "ठिबक", "ड्रिप", "टपक"],
    "sprinkler": ["sprinkler", "तुषार", "स्प्रिंकलर", "फव्वारा"],
    "borewell": ["borewell", "bore well", "bore", "tubewell", "बोरवेल", "बोअरवेल", "बोअर", "ट्यूबवेल", "कूपनलिका"],
    "well": ["well", "kuan", "vihir", "कुआं", "कुआँ", "कुएं", "विहीर", "विहिर"],
    "canal": ["canal", "kalva", "नहर", "कालवा", "कॅनॉल"],
    "farm_pond": ["farm pond", "shettale", "तालाब", "शेततळे", "शेततळं"],
    "river": ["river", "nadi", "नदी"],
    "rainfed": ["rainfed", "rain", "rains", "rainwater", "no irrigation", "barish", "बारिश", "पाऊस", "पावसावर", "कोरडवाहू", "वर्षा"],
}


def parse_irrigation(text: str) -> dict:
    t = _norm(text).lower()
    found = [k for k, words in IRRIGATION_WORDS.items() if _match_any(t, words)]
    if "borewell" in found and "well" in found and not re.search(r"(?<!bore)\s*\bwell\b|कुआं|विहीर", t.replace("borewell", "")):
        found.remove("well")
    if not found:
        return {"issue": "none_detected", "types": [], "raw": text.strip()}
    return {"issue": None, "types": found, "raw": text.strip()}


MONTHS = {
    1: ["january", "jan", "जनवरी", "जानेवारी"], 2: ["february", "feb", "फरवरी", "फेब्रुवारी"],
    3: ["march", "mar", "मार्च"], 4: ["april", "apr", "अप्रैल", "एप्रिल"], 5: ["may", "मई", "मे"],
    6: ["june", "jun", "जून"], 7: ["july", "jul", "जुलाई", "जुलै"], 8: ["august", "aug", "अगस्त", "ऑगस्ट"],
    9: ["september", "sept", "sep", "सितंबर", "सप्टेंबर"], 10: ["october", "oct", "अक्टूबर", "ऑक्टोबर"],
    11: ["november", "nov", "नवंबर", "नोव्हेंबर"], 12: ["december", "dec", "दिसंबर", "डिसेंबर"],
}
SEASONS = {
    "kharif": ["kharif", "monsoon", "kharip", "खरीफ", "खरीप", "मानसून", "पावसाळा", "बरसात"],
    "rabi": ["rabi", "winter", "रबी", "रब्बी", "सर्दी", "हिवाळा"],
    "summer": ["summer", "zaid", "उन्हाळी", "गर्मी", "जायद", "उन्हाळा"],
}


def season_for_month(m: int) -> str:
    if m in (6, 7, 8, 9):
        return "kharif"
    if m in (10, 11, 12, 1):
        return "rabi"
    return "summer"


def parse_sowing(text: str) -> dict:
    t = _norm(text).lower()
    months = [m for m, words in MONTHS.items() if _match_any(t, words)]
    season = next((s for s, words in SEASONS.items() if _match_any(t, words)), None)
    if not season and months:
        season = season_for_month(months[0])
    if not months and not season:
        return {"issue": "none_detected", "raw": text.strip()}
    return {"issue": None, "months": months, "season": season, "raw": text.strip()}


ACTIVITIES = {
    "land_preparation": ["plough", "plow", "plowed", "tilling", "tilled", "harrow", "field preparation", "nangar", "jutai",
                          "जुताई", "हल", "नांगर", "नांगरणी", "मशागत", "वखरणी", "कुळव", "खेत तैयार"],
    "sowing": ["sow", "sowing", "sowed", "sown", "seed", "seeds", "planted", "planting", "buvai", "perni", "बुवाई",
               "बोवाई", "बुआई", "बीज", "पेरणी", "पेरले", "पेरली", "लागवड", "बोया"],
    "germination": ["germinat", "sprout", "sprouted", "ugaa", "uga", "ankur", "अंकुर", "अंकुरण", "उगवण", "उगवले", "उगले", "उग आया"],
    "selling": ["sell", "sold", "selling", "becha", "bech", "vikri", "vikla", "vikले", "mandi", "market", "बेचा", "बेची", "बिक्री",
                 "बेचना", "विकले", "विकली", "विक्री", "मंडी", "बाजार", "बाजारात"],
    "flowering": ["flower", "flowering", "bloom", "phool", "phul", "फूल", "फुल", "फुलोरा", "फुले", "मोहोर"],
    "pod_formation": ["pod", "pods", "sheng", "fali", "phali", "फली", "फलियाँ", "शेंग", "शेंगा", "दाणे भर"],
    "harvest": ["harvest", "cutting", "katai", "kaapni", "कटाई", "काढणी", "कापणी", "वेचणी", "तोड़ाई"],
    "pest_disease": ["insect", "pest", "pests", "worm", "worms", "disease", "spray", "keede", "kide", "कीड़", "कीडे", "कीट", "इल्ली",
                      "रोग", "फवारणी", "छिड़काव", "किडे", "कीड"],
    "fertiliser": ["fertili", "urea", "dap", "manure", "compost", "khad", "khat", "खाद", "उर्वरक", "यूरिया",
                    "खत", "युरिया", "शेणखत"],
    "weeding": ["weed", "weeds", "weeding", "nindai", "khurpani", "निराई", "गुड़ाई", "खुरपणी", "तण", "निंदणी", "कोळपणी"],
    "irrigation": ["irrigat", "water", "watered", "watering", "paani", "pani", "sinchai", "पानी", "सिंचाई", "पाणी", "सिंचन"],
    "observation": ["noticed", "saw", "checked", "देखा", "पाहिले", "पाहिलं", "बघितलं"],
}

ACTIVITY_STAGE = {
    "land_preparation": "field_preparation",
    "sowing": "sowing",
    "germination": "germination",
    "fertiliser": "fertilizer",
    "weeding": "weeding",
    "irrigation": "irrigation",
    "pest_disease": "spraying",
    "flowering": "flowering",
    "pod_formation": "pod_formation",
    "harvest": "harvest",
    "selling": "selling",
}


def classify_activity(text: str) -> dict:
    t = _norm(text).lower()
    for act, words in ACTIVITIES.items():
        if _match_any(t, words):
            return {"activity": act, "stage": ACTIVITY_STAGE.get(act)}
    return {"activity": "other", "stage": None}


STATUS_WORDS = [
    ("rejected", ["reject", "nahi mila", "नामंजूर", "खारिज", "अस्वीकार", "रद्द"]),
    ("approved", ["approv", "sanction", "mil gaya", "मंजूर", "स्वीकृत", "मिल गया", "मिळाले", "मिळालं"]),
    ("awaiting_response", ["waiting", "wait", "intezaar", "pending response", "इंतजार", "इंतज़ार", "प्रतीक्षा", "वाट"]),
    ("application_submitted", ["applied", "application submit", "form submit", "apply kar", "form bhar", "अर्ज केला",
                                "अर्ज भरला", "आवेदन कर", "आवेदन जमा", "फॉर्म भर", "अर्ज दिला"]),
    ("documents_submitted", ["documents submit", "document submit", "docs submit", "submitted documents",
                              "documents de", "kagaz jama", "कागजात जमा", "दस्तावेज जमा", "दस्तावेज़ जमा",
                              "कागदपत्रे जमा", "कागदपत्रे दिली", "कागदपत्र दिले", "documents diye", "submit kar diye"]),
    ("documents_pending", ["documents pending", "collecting", "gather", "documents baaki", "kagaz baaki",
                            "दस्तावेज बाकी", "कागजात बाकी", "कागदपत्रे बाकी", "जमा करत", "जुटा"]),
    ("checking_eligibility", ["eligib", "patra", "पात्र", "योग्यता", "पात्रता"]),
]


def interpret_scheme_update(text: str) -> str | None:
    t = _norm(text).lower()
    for status, words in STATUS_WORDS:
        if _match_any(t, words):
            return status
    return None


def parse_field(field: str, text: str, context: dict | None = None) -> dict:
    context = context or {}
    if field == "name":
        v = extract_name(text) or _first_words(text, 3)
        return {"issue": None if v else "empty", "value": v}
    if field == "village":
        v = extract_village(text) or _first_words(text, 3)
        return {"issue": None if v else "empty", "value": v, "location": geo.resolve_location(text)}
    if field == "location":
        return geo.resolve_location(text)
    if field == "land":
        return parse_land(text)
    if field == "budget":
        return parse_budget(text, context.get("land_acres"))
    if field == "crops":
        return parse_crops(text)
    if field == "irrigation":
        return parse_irrigation(text)
    if field == "sowing":
        return parse_sowing(text)
    return {"issue": None, "value": (text or "").strip()}
