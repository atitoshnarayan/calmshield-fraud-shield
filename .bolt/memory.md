# Project memory

## Product intent & audience

- CalmShield: scam-call protection app. Users speak/paste suspicious call text; get risk analysis (SAFE / WARNING / DANGER / CRITICAL) with tailored explanations.
- Features: live listening transcript, 3 live scam demo scenarios (e.g., fake police/CBI threats), "Read Aloud" panic-breaker, WhatsApp family alert (SOS — protected, never alter), quick-dial 1930 Cyber Helpline badge.
- Audience: everyday users/elderly parents in an Indian context (Mumbai police, CBI, Aadhaar, RBI, UPI/KYC/job-offer scams). Design must stay effortless for stressed elderly readers.
- Stack: Vite + React (single `App.tsx` so far). Backend `/api/analyze.js` at project root (Vercel-style) with a Supabase edge function backup path.

## Brand personality & voice

- Calm, warm, reassuring friend-to-parent tone — human and conversational ("Hey, take a deep breath…"), never robotic or alarmist, even for danger alerts.
- Demo scammer sounds distinct (slightly lower/brisker) vs. CalmShield's gentle helper.
- All UI copy in clear plain English.

## Visual design & UX direction

- Trustworthy modern consumer-safety look inspired by Stripe/Apple Health clarity; light and airy, not cookie-cutter.
- Palette: bg `#F8FAFC`, white cards with `#E2E8F0` borders + soft shadows; trust navy `#0F172A`, action teal `#0D9488`, warning amber `#D97706`, danger crimson `#DC2626` with `#FEF2F2` tint.
- Typography: Plus Jakarta Sans (or Inter); bold hero headline, ≥18px body, generous padding (p-6/p-8), rounded-2xl cards.
- Layout: compact trust header (shield logo left; status pill + 1930 helpline badge right) → hero command card (1-line value prop, pulsing teal "Start Listening to Call" pill that turns red while active with animated waveform bars, "Try a Live Scam Demo" bar with 3 icon pill buttons + Sound On/Off toggle) → 2-column workspace (stacks on mobile): left = transcript as speech bubbles with inline red/amber tactic badges (Fake Authority, Secrecy, Urgency, Money Trap, Fake Case); right = Threat Meter card that starts calm green ("No threats detected yet") and smoothly transitions to a red "STOP — LIKELY SCAM" shield with tactic pills, Reality Check box, large Read Aloud button, "Say this & Hang Up" script, green WhatsApp CTA. Paste box sits under transcript.
- Subtle smooth transitions on risk-level changes; crisp lucide-react icons (per `.bolt/prompt` conventions).
- Header status pill: "Gemini AI Live" (on success) vs "Offline Shield Active" (fallback). Upgrades must be additive — never break existing UI logic.

## Decisions, constraints & rationale

- Demo playback: async sequential loop keyed by `demoRunId` ref; waits for each utterance's `onend` (with `onerror` fallback), 700ms pause between lines; Sound OFF uses 2.5s spacing. Stop/scenario switch/Read Aloud cancel via `window.speechSynthesis.cancel()`. No fixed `setInterval` timers.
- Demo lines stay short (<15 words) so Chrome's speech engine never stalls.
- Two voice profiles (both listen to `voiceschanged`, exclude novelty voices: Fred, Albert, Zarvox, Trinoids, Bad News, Bells, Whisper, Cellos):
  - Read Aloud (calm helper): prefer Samantha, Google US English, Karen, Moira, Microsoft Aria/Jenny — rate 0.94, pitch 1.0.
  - Demo scammer: prefer Daniel, Google UK English Male, Rishi, Alex — rate 0.98, pitch 0.92.
- Backend Gemini prompt (`gemini-3.5-flash-lite`) evaluates full meaning, tone, and psychological intent — not keywords. Calibration: SAFE 0–15%, WARNING 30–65% (ambiguous claims), DANGER 75–99% (pressure/secrecy/money traps). Explanations must quote the user's exact words and tailor `realityCheck`/`whatToSay` to the scenario. Same prompt synced to the Supabase edge function backup.
- Frontend sends full accumulated transcript to `/api/analyze`; offline rulebook fallback only on failure or non-200. Offline analyzer kept in sync with backend calibration: authority claim only → WARNING (~40–50%); + threats/parcel/warrant/Aadhaar → DANGER (~75–85%); + secrecy or money/OTP/RBI safe account → CRITICAL (95%+); benign → SAFE (~5%).
- Red flag detection highlights suspicious transcript lines inline with tactic badges as they arrive.
- Imports use `@/` → `src/` alias (per `.bolt/prompt`); no extra UI/icon packages.

## Open questions & assumptions

- Gemini key still not configured — header shows "Offline Shield Active" until added; confirm key setup/Vercel deployment.
- Verify `gemini-3f-flash-lite`→ actually `gemini-3.5-flash-lite` is a valid Gemini model ID at deploy time.
- Voice quality depends on device/browser available voices; assumed acceptable degradation with preference lists.
- Redesign verified only via successful build, no browser preview — needs a visual check.