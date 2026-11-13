"""Text-to-speech service. Swap provider by replacing synthesize()."""
import logging
import os
import httpx

log = logging.getLogger("kisan.tts")

SARVAM_URL = "https://api.sarvam.ai/text-to-speech"
MODEL = "bulbul:v4-flash"
LANG_CODES = {"en": "en-IN", "hi": "hi-IN", "mr": "mr-IN"}
VOICES = {"en-IN": "shubh_en_narration", "hi-IN": "shubh_hi_customer", "mr-IN": "nilesh_mr_conversation"}


async def synthesize(text: str, lang: str) -> dict:
    key = os.environ.get("SARVAM_API_KEY")
    code = LANG_CODES[lang]
    if not key:
        return {"generated": False, "reason": "not_configured"}
    payload = {"text": text, "language_code": code, "model": MODEL, "speaker": VOICES[code],
               "speech_sample_rate": 24000, "enable_preprocessing": True}
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(SARVAM_URL, json=payload,
                                  headers={"api-subscription-key": key, "Content-Type": "application/json"})
        if r.status_code >= 400:
            log.warning("Sarvam TTS failed status=%s", r.status_code)
            return {"generated": False, "reason": "credits" if r.status_code in (402, 429) else "provider_error"}
        audio = (r.json().get("audios") or [None])[0]
        if not audio:
            return {"generated": False, "reason": "provider_error"}
        return {"generated": True, "audio_base64": audio, "mime_type": "audio/wav"}
    except (httpx.HTTPError, ValueError) as exc:
        log.warning("Sarvam TTS unavailable: %s", type(exc).__name__)
        return {"generated": False, "reason": "unavailable"}
