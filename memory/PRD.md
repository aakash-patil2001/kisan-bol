# Kisan Bol — PRD

## Original problem statement
Build Kisan Bol — a voice-first, mobile-first AI agricultural companion for farmers in Nashik district, Maharashtra ("Bolega Kisan Toh Badhega Kisan"). Languages EN/HI/MR; MVP crops Jowar, Bajra, Soybean, Maize, Cotton. No STT (support Wispr Flow / device dictation). Sarvam Bulbul v4 Flash TTS only on Listen click with text fallback. Provider-independent AI layer with clearly labelled demo logic. Journey: landing (rotating Get Started) → language selection → conversational onboarding with confirmation → Nashik validation + coming-soon → conversational farm details with validation (budget clarifications) → demo crop recommendations → dashboard (Farm Diary, illustrative progress tracker with "What should I do next?", Technology & Government Schemes sample content, scheme interest tracker with natural-language updates confirmed before change). No invented yields/profits/deadlines; no government submission.

User choices: returning farmers resume by mobile number (demo, no OTP); Nashik validation by matching taluka/known town names; calm male voice.

## Architecture
- Backend FastAPI (`server.py`) + modules in `backend/kisan/`: `geo.py` (configurable supported districts/talukas/towns), `nlp.py` (deterministic demo interpreter – swap for LLM), `recommend.py` (rule-based demo), `content.py` (crops, illustrative lifecycle, sample schemes/tech, trilingual), `tts.py` (Sarvam bulbul:v4-flash; voices shubh_en_narration / shubh_hi_customer / nilesh_mr_conversation).
- Mongo collections: farmers, diary_entries, scheme_tracks.
- Frontend React: pages Landing, LanguageSelect, Phone, AboutYou, FarmDetails, Crops, Dashboard, ComingSoon; i18n in `src/lib/i18n.js`; step-based route guard.

## Personas
Nashik smallholder farmer, low tech comfort, prefers Marathi/Hindi, uses phone dictation.

## Implemented (2026-11-13)
- Full journey above, trilingual UI, server-side location gating (403 for non-supported farmers on farm endpoints).
- Diary activity classification → lifecycle stage → progress (stages recorded / sample stages), What-next dialog.
- Scheme tracker with status flow, NL interpretation + confirm, manual status select.
- TTS on demand with cache; graceful fallback toasts.
- Tested E2E (iteration_1); fixes applied: diary date 422, English selection on fresh device, parser false positives, error toasts, village→taluka resolution.

## Backlog
- P0: none blocking.
- P1: real LLM interpreter behind nlp.py; verified scheme data (eligibility/deadlines/links); verified crop lifecycle data per crop; OTP verification for mobile.
- P2: STT integration; more districts; offline support.

## Next tasks
- Plug verified scheme dataset; add per-crop lifecycle overrides.
