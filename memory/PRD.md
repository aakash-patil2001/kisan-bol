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

## Feature 1 — Last-season onboarding (done 2026-11-29)
- New flow `/last-season` (one question per screen, voice/tap): crops, problems (multi), harvest quintals, sell price, buyer type, buyer name (optional), payment status. Skippable; reachable from dashboard card + Settings.
- Stored in `farmers.last_season` (Mongo). New endpoints: `GET/PUT /api/farmers/{id}/last-season`; `/api/content` now returns `last_season_options`.
- MSP comparison: `backend/kisan/data/msp.json` (official PIB/CCEA values, source_url each) + `kisan/data.py` loader `msp_for(crop)`. Shows "You sold at ₹X; MSP was ₹Y (season)" or "MSP data not available yet". Never guesses.
- MSP lookup uses the most recent available marketing season per crop (assumption, since the farmer isn't asked the exact year).

## Feature 2 — Scheme eligibility check (done 2026-11-29)
- `backend/kisan/data/schemes.json` — 7 verified schemes (PM-KISAN, PMFBY, KCC, Soil Health Card, PM-KUSUM, Namo Shetkari, MahaDBT) with trilingual name/benefit/eligibility/documents, ordered steps, apply website + offline, status link, helplines, source_url, last_verified, and data-driven `rules`.
- `backend/kisan/eligibility.py` — rules engine (ops eq/ne/in/nin/gte/lte/truthy/falsy; fail=exclude→not_eligible, fail=confirm/unknown→maybe). `data.py` loads schemes + resolves default_steps.
- Endpoints: `GET`/`POST /api/farmers/{id}/eligibility` (profile stored on farmer, returns grouped results). `/api/content` schemes now sourced from schemes.json (compat fields kept for old SchemesPanel/Tracker). Old 6 sample schemes replaced; dropped pmksy_micro & mh_farm_pond (covered by MahaDBT).
- Frontend: `EligibilityCheck.jsx` (questionnaire pre-filled from onboarding + 3-group results) and `SchemeResultCard.jsx` (benefit, docs, steps, tap-to-open apply/status, tap-to-call helpline, source). Shown above scheme list in Learn → Government schemes tab. Always shows "Final eligibility is decided by the government department."

### TO_VERIFY (Feature 2)
- Helpline numbers: KCC, Soil Health Card, Namo Shetkari, MahaDBT (shown as "Number not verified yet").
- KCC status-check link (none shown yet).
- PM-KUSUM central scheme continuation beyond 31 Mar 2026 (noted in scheme).
- PM-KISAN status link currently points to pmkisan.gov.in home (Beneficiary Status lives there).

## Feature 3 — Crop diary stage validation (done 2026-11-29)
- `backend/kisan/data/crop_stages.json` — ordered stages per crop. Soybean has 11 (field_preparation→sowing→germination→irrigation→weeding→fertilizer→spraying→flowering→pod_formation→harvest→selling); generic `default` for other crops. Each stage has `core` (gates progress) and `flexible` (allowed out of order, e.g. irrigation).
- `nlp.py` — new activity keywords + ACTIVITY_STAGE mapping (germination, flowering, pod_formation, selling; fertiliser→fertilizer, pest→spraying).
- `add_diary`: classifies activity → stage; if a later stage is logged before an earlier CORE stage (and not flexible-resolved), returns `needs_confirmation` with target+missing instead of saving. Options: Yes→`backfill` missing stages (dated) then save; No/Something else→`as_note` (stage null). Progress recomputed; `next` now points to an upcoming stage. `/content` lifecycle now = all stage defs.
- Frontend `DiaryCard`: confirmation prompt in farmer's language with Listen + 3 options, flexible hint for pre-sowing watering; backfilled entries labelled.
- No TO_VERIFY (stage timings are illustrative, labelled as such).
