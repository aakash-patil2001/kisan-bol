"""Geographic validation. Add districts to SUPPORTED_DISTRICTS to expand coverage."""
import re

SUPPORTED_DISTRICTS = {
    "nashik": {
        "name": "Nashik",
        "state": "Maharashtra",
        "aliases": ["nashik", "nasik", "नाशिक", "नासिक"],
        "talukas": {
            "Nashik": ["nashik", "nasik", "नाशिक", "नासिक"],
            "Igatpuri": ["igatpuri", "इगतपुरी"],
            "Trimbakeshwar": ["trimbakeshwar", "trimbak", "त्र्यंबकेश्वर", "त्र्यंबक", "त्रिंबकेश्वर"],
            "Dindori": ["dindori", "dindori", "दिंडोरी", "दिंडोडी"],
            "Peth": ["peth", "पेठ"],
            "Surgana": ["surgana", "सुरगाणा", "सुरगाना"],
            "Kalwan": ["kalwan", "कळवण", "कलवण"],
            "Deola": ["deola", "devla", "देवळा", "देवला"],
            "Baglan": ["baglan", "satana", "बागलाण", "बागलान", "सटाणा"],
            "Malegaon": ["malegaon", "मालेगाव", "मालेगांव"],
            "Nandgaon": ["nandgaon", "नांदगाव", "नांदगांव", "नंदगांव"],
            "Chandwad": ["chandwad", "चांदवड"],
            "Niphad": ["niphad", "निफाड"],
            "Sinnar": ["sinnar", "सिन्नर"],
            "Yeola": ["yeola", "yevla", "येवला", "येवले"],
        },
        "towns": {
            "Ozar": ("Niphad", ["ozar", "ojhar", "ओझर"]),
            "Lasalgaon": ("Niphad", ["lasalgaon", "लासलगाव", "लासलगांव"]),
            "Pimpalgaon Baswant": ("Niphad", ["pimpalgaon baswant", "pimpalgaon", "पिंपळगाव बसवंत", "पिंपळगाव"]),
            "Sayakheda": ("Niphad", ["sayakheda", "सायखेडा"]),
            "Manmad": ("Nandgaon", ["manmad", "मनमाड"]),
            "Nampur": ("Baglan", ["nampur", "नामपूर"]),
            "Ghoti": ("Igatpuri", ["ghoti", "घोटी"]),
            "Deolali": ("Nashik", ["deolali", "देवळाली"]),
            "Vani": ("Dindori", ["vani", "wani", "वणी"]),
        },
    }
}

OUTSIDE_PLACES = {
    "Pune": ("Pune", "Maharashtra", ["pune", "poona", "पुणे"]),
    "Mumbai": ("Mumbai", "Maharashtra", ["mumbai", "bombay", "मुंबई"]),
    "Thane": ("Thane", "Maharashtra", ["thane", "ठाणे"]),
    "Palghar": ("Palghar", "Maharashtra", ["palghar", "पालघर"]),
    "Nagpur": ("Nagpur", "Maharashtra", ["nagpur", "नागपूर", "नागपुर"]),
    "Aurangabad": ("Chhatrapati Sambhajinagar", "Maharashtra", ["aurangabad", "sambhajinagar", "औरंगाबाद", "संभाजीनगर"]),
    "Ahmednagar": ("Ahilyanagar", "Maharashtra", ["ahmednagar", "ahilyanagar", "अहमदनगर", "अहिल्यानगर"]),
    "Jalgaon": ("Jalgaon", "Maharashtra", ["jalgaon", "जळगाव", "जलगांव"]),
    "Dhule": ("Dhule", "Maharashtra", ["dhule", "धुळे", "धुले"]),
    "Nandurbar": ("Nandurbar", "Maharashtra", ["nandurbar", "नंदुरबार"]),
    "Satara": ("Satara", "Maharashtra", ["satara", "सातारा"]),
    "Sangli": ("Sangli", "Maharashtra", ["sangli", "सांगली"]),
    "Kolhapur": ("Kolhapur", "Maharashtra", ["kolhapur", "कोल्हापूर", "कोल्हापुर"]),
    "Solapur": ("Solapur", "Maharashtra", ["solapur", "सोलापूर", "सोलापुर"]),
    "Latur": ("Latur", "Maharashtra", ["latur", "लातूर", "लातुर"]),
    "Beed": ("Beed", "Maharashtra", ["beed", "बीड"]),
    "Jalna": ("Jalna", "Maharashtra", ["jalna", "जालना"]),
    "Akola": ("Akola", "Maharashtra", ["akola", "अकोला"]),
    "Amravati": ("Amravati", "Maharashtra", ["amravati", "अमरावती"]),
    "Delhi": ("Delhi", "Delhi", ["delhi", "दिल्ली"]),
    "Surat": ("Surat", "Gujarat", ["surat", "सूरत"]),
    "Indore": ("Indore", "Madhya Pradesh", ["indore", "इंदौर", "इंदूर"]),
    "Bhopal": ("Bhopal", "Madhya Pradesh", ["bhopal", "भोपाल"]),
}

_DEV = "\u0900-\u097F"


def _has(text: str, alias: str) -> bool:
    if re.search(f"[{_DEV}]", alias):
        # Devanagari: suffixes attach to words (निफाडला), so only check the start boundary
        return re.search(f"(?<![{_DEV}]){re.escape(alias)}", text) is not None
    return re.search(rf"(?<![a-z]){re.escape(alias)}(?![a-z])", text) is not None


def resolve_location(text: str) -> dict:
    """Return supported / outside / unknown for free text."""
    t = (text or "").lower()
    for key, d in SUPPORTED_DISTRICTS.items():
        for town, (taluka, aliases) in d["towns"].items():
            if any(_has(t, a) for a in aliases):
                return {"status": "supported", "district": d["name"], "state": d["state"], "taluka": taluka, "town": town}
        for taluka, aliases in d["talukas"].items():
            if taluka == "Nashik":
                continue
            if any(_has(t, a) for a in aliases):
                return {"status": "supported", "district": d["name"], "state": d["state"], "taluka": taluka, "town": None}
        if any(_has(t, a) for a in d["aliases"]):
            return {"status": "supported", "district": d["name"], "state": d["state"], "taluka": None, "town": None}
    for place, (district, state, aliases) in OUTSIDE_PLACES.items():
        if any(_has(t, a) for a in aliases):
            return {"status": "outside", "district": district, "state": state, "taluka": None, "town": place}
    return {"status": "unknown", "district": None, "state": None, "taluka": None, "town": None}


def validate_fields(taluka: str | None, district: str | None) -> dict:
    """Validate confirmed taluka/district fields. Only explicit matches count as supported."""
    d_res = resolve_location(district or "") if district else None
    t_res = resolve_location(taluka or "") if taluka else None
    if d_res and d_res["status"] == "outside":
        return d_res
    if t_res and t_res["status"] == "supported":
        return t_res
    if d_res and d_res["status"] == "supported":
        if t_res and t_res["status"] == "outside":
            return t_res
        return {**d_res, "taluka": taluka or None}
    if t_res and t_res["status"] == "outside":
        return t_res
    return {"status": "unknown", "district": district, "state": None, "taluka": taluka, "town": None}


def supported_talukas() -> list[str]:
    return [t for d in SUPPORTED_DISTRICTS.values() for t in d["talukas"].keys()]
