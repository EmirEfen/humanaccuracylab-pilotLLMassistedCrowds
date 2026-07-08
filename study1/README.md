# Study 1 — humanaccuracylab.com/study1

Built from `study1-spec.md`. Stack: Vite + React SPA, Netlify Functions, Supabase Postgres (EU/Frankfurt).

## What's implemented

- `sql/schema.sql` — the exact schema and `assign_and_create_participant` function from the spec. Run this in the Supabase SQL editor before anything else.
- `public/config/questions.json` — the swappable question config. Replace this file (and redeploy) for a new study; no code changes needed.
- `src/` — React SPA: welcome page (Turnstile verification + HAL logo) → screening question → Prolific ID entry (if applicable) → consent form → assign → instructions (conditional LLM paragraph) → render question sequence → chat panel for `llm_*` conditions → demographics questionnaire (gender, age, engagement methods, true/false attention check) → completion screen. `/assign` isn't called until consent is given.
- Demographics questionnaire — fixed (not part of `questions.json`), one page, submitted as a batch after the last prediction question. Answers land in `responses` with `question_id` values `gender`/`age`/`engagement_methods`/`sun_check`; `engagement_methods` is a JSON string `{"selected": [...], "other_text": "..."}`.
- `netlify/functions/` — `assign.js`, `submit-response.js`, `chat.js`, `complete.js`, `export.js`, `verify-turnstile.js`, `log-event.js`, plus shared helpers in `netlify/functions/lib/` (not deployed as endpoints themselves).
- `scripts/test-assign-concurrency.mjs` — concurrency test described in the spec's testing section.
- Tab-switch tracking — `attention_events` table logs `tab_hidden`/`tab_visible` per participant, silently, via `log-event.js`. Query with `select participant_id, count(*) from attention_events where event_type = 'tab_hidden' group by participant_id;`.

## Things flagged rather than guessed silently

1. **`EXPORT_SECRET`** — the spec requires shared-secret auth on `/export` but it isn't in the "already set" env var list. You need to add it in Netlify (Site settings → Environment variables). Generate something long and random, e.g. `openssl rand -hex 32`.
2. **`ANTHROPIC_MODEL` / `OPENAI_MODEL`** — defaults are now the cheapest current-generation model per provider (`claude-haiku-4-5-20251001`, `gpt-4.1-nano`) since you're in testing. Both are env-overridable from the Netlify dashboard with no code change once you want a stronger model.
3. **`PROLIFIC_COMPLETION_CODE`** — spec says hardcode or config value; implemented as an env var. Falls back to a visible placeholder string (`COMPLETION_CODE_NOT_SET`) if unset, so a misconfiguration is obvious instead of silently showing a blank/wrong code.
4. **Turnstile keys** (`TURNSTILE_SECRET_KEY`, `VITE_TURNSTILE_SITE_KEY`) — new requirement for the bot-verification widget on the welcome page, not in the original spec. You need a free Cloudflare account to generate these (see Setup below).
5. **HAL logo** — `WelcomeScreen.jsx` references `/public/hal-logo.png`, but I couldn't extract the image file you pasted into chat — save it into `study1/public/hal-logo.png` yourself before deploying, or the welcome page will show a broken image icon.

## Setup

1. **Supabase**: create the EU (Frankfurt) project if not already done, enable connection pooling, run `sql/schema.sql` in the SQL editor.
2. **Netlify env vars**: confirm `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` (service_role), `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` are set, and add `EXPORT_SECRET`, `PROLIFIC_COMPLETION_CODE`, `TURNSTILE_SECRET_KEY`, `VITE_TURNSTILE_SITE_KEY` (see above).
3. **Cloudflare Turnstile**: sign up free at [dash.cloudflare.com](https://dash.cloudflare.com/?to=/:account/turnstile), create a widget for `study1.humanaccuracylab.com` (and your Netlify preview domain), copy the site key into `VITE_TURNSTILE_SITE_KEY` and the secret key into `TURNSTILE_SECRET_KEY`.
4. **HAL logo**: drop the logo file at `study1/public/hal-logo.png`.
5. **GitHub + Netlify**: push this repo to GitHub, connect the repo in Netlify, confirm auto-deploy on push to `main` is on. Build command and publish dir are already set in `netlify.toml`.
6. **Domain**: confirm `study1.humanaccuracylab.com` CNAME + HTTPS are live (per spec, should already be configured).

## Local development

```bash
npm install
npm run dev          # Vite dev server, frontend only
# in a separate terminal, for functions:
npx netlify dev      # serves functions + proxies frontend together, if you have the Netlify CLI
```

## Testing before real participants (per spec)

1. **Concurrency / balanced assignment** — the one thing that fails silently if the advisory lock isn't wired correctly:
   ```bash
   node scripts/test-assign-concurrency.mjs https://study1.humanaccuracylab.com 20
   ```
   Confirm the three conditions land within 1 of each other.

2. **Manual full run through each of the 3 conditions** (`control`, `llm_anthropic`, `llm_openai`) — verify rows land in `participants`, `responses`, `llm_messages` (for the two LLM conditions), and `participants_payment` (if a `PROLIFIC_PID` was passed).

3. **HTTPS check**:
   ```bash
   curl -I https://study1.humanaccuracylab.com
   ```

## GDPR boundary (non-negotiable, per spec)

`participants_payment` is a separate table and is never queried or joined in `netlify/functions/export.js` — see the comment block at the top of that file. If you ever add a new export or reporting query, keep this boundary; don't join through `participants_payment`.

## Export format

`/export` returns **one CSV covering every participant**, not one file per participant — one row per response, joined to that participant's `condition`, `source`, `completed` flag, and `participant_started_at` / `participant_completed_at` timestamps (the latter two repeat on every row for a given participant, since they're joined in — group by `participant_id` downstream if you want one line per participant instead).
