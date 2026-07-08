# Study 1 — humanaccuracylab.com/study1

Built from `study1-spec.md`. Stack: Vite + React SPA, Netlify Functions, Supabase Postgres (EU/Frankfurt).

## What's implemented

- `sql/schema.sql` — the exact schema and `assign_and_create_participant` function from the spec. Run this in the Supabase SQL editor before anything else.
- `public/config/questions.json` — the swappable question config. Replace this file (and redeploy) for a new study; no code changes needed.
- `src/` — React SPA: welcome page (verification captcha) → screening question → Prolific ID entry (if applicable) → consent form → assign → render question sequence → chat panel for `llm_*` conditions → completion screen. `/assign` isn't called until consent is given.
- `netlify/functions/` — `assign.js`, `submit-response.js`, `chat.js`, `complete.js`, `export.js`, plus shared helpers in `netlify/functions/lib/` (not deployed as endpoints themselves).
- `scripts/test-assign-concurrency.mjs` — concurrency test described in the spec's testing section.

## Two things the spec left open — flagging rather than guessing silently

1. **`EXPORT_SECRET`** — the spec requires shared-secret auth on `/export` but it isn't in the "already set" env var list. You need to add it in Netlify (Site settings → Environment variables). Generate something long and random, e.g. `openssl rand -hex 32`.
2. **`ANTHROPIC_MODEL` / `OPENAI_MODEL`** — the spec doesn't pin exact model names. Defaults are `claude-sonnet-5` and `gpt-4o-mini`, but both are env-overridable from the Netlify dashboard with no code change if you want different models.
3. **`PROLIFIC_COMPLETION_CODE`** — spec says hardcode or config value; implemented as an env var. Falls back to a visible placeholder string (`COMPLETION_CODE_NOT_SET`) if unset, so a misconfiguration is obvious instead of silently showing a blank/wrong code.

None of these touch the schema or stack — flagging per your instruction to ask before deviating from either.

## Setup

1. **Supabase**: create the EU (Frankfurt) project if not already done, enable connection pooling, run `sql/schema.sql` in the SQL editor.
2. **Netlify env vars**: confirm `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` (service_role), `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` are set, and add `EXPORT_SECRET` + `PROLIFIC_COMPLETION_CODE` (see above).
3. **GitHub + Netlify**: push this repo to GitHub, connect the repo in Netlify, confirm auto-deploy on push to `main` is on. Build command and publish dir are already set in `netlify.toml`.
4. **Domain**: confirm `study1.humanaccuracylab.com` CNAME + HTTPS are live (per spec, should already be configured).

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
