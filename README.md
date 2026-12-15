# Blogen

Turns a Telegram channel export (`result.json`) into a fast, beautiful, static articles website.
The interface is Uzbek (Latin). Everything is processed in the browser; the output is one zip that
can be dropped onto [Vercel Drop](https://vercel.com/drop).

## How it works

```
Browser (generator app, Next.js)
 ├─ UI: Yuklash → Tahlil → Koʻrib chiqish → Tayyor
 ├─ pipeline.worker   parse result.json → markdown/plain text → title/excerpt → rule filters
 ├─ AI step (main thread, fetch)
 │    a) default: POST /api/ai/{taxonomy,classify,split-topic} → Gemini with our key (rate limited)
 │    b) fallback: browser → Gemini directly with the user's own key (kept in memory)
 └─ build.worker      TF-IDF similarity → graph → HTML templates → icons (OffscreenCanvas) → zip
```

The server never sees the JSON file or full texts, only `{id, title, excerpt ≤ 300}` batches.

## Develop

```bash
pnpm install
cp .env.example .env.local        # fill GEMINI_API_KEY (and Upstash for production)
pnpm dev
pnpm test                         # vitest (unit)
pnpm build && pnpm e2e            # playwright (uses system Chrome)
pnpm fixtures                     # regenerate synthetic fixtures (fixtures/*.json)
```

Quality gates covered by e2e: zip contents and links, map node count, PWA install + offline,
WCAG AA (axe) in both themes, Lighthouse ≥ 95 (performance, accessibility, best practices).
Manual real-AI check: `AI_E2E=1 pnpm exec next start -p 3101` then `AI_E2E=1 pnpm exec playwright test e2e/ai-real.spec.ts`.

## Where to change things

| What | Where |
| --- | --- |
| Ad words, ad hashtags, min length, link/price threshold | `src/core/config/filters.config.ts` (tests: `src/core/filters.test.ts`) |
| Reason labels | `src/core/types.ts` (`EXCLUDE_LABELS`) |
| Title / excerpt rules | `src/core/titles.ts`, `src/core/text.ts` |
| AI model | `GEMINI_MODEL` env var (list models with your key at `GET /v1beta/models`) |
| AI prompts, output schemas | `src/ai/prompts.ts`, `src/ai/schemas.ts` |
| Topic balance | `TOPIC_MAX_SHARE` env, logic in `src/ai/orchestrate.ts` (`balance`) |
| Rate limits | `AI_CALLS_PER_IP_PER_DAY`, `AI_GLOBAL_CALLS_PER_DAY` (`src/server/ratelimit.ts`; day resets at midnight Asia/Tashkent) |
| Similarity (threshold, boost, top-k) | `src/core/similarity.ts` |
| Generated site markup / CSS / JS | `src/site/templates.ts`, `public/site-assets/*` |
| Fonts, search library | `public/site-assets/fonts`, `public/site-assets/vendor` (OFL fonts, MiniSearch) |

## Deploy (Vercel Hobby)

1. `vercel link` (or import the repo), then add the env vars from `.env.example`
   (`vercel env add GEMINI_API_KEY production`, …).
2. `vercel deploy --prod`.
3. Create a free Upstash Redis database and set `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.

## Security notes

- Secrets live only in server env / `.env.local`; the user's own Gemini key never reaches our server.
- AI routes validate input with zod (≤ 50 items, ≤ 300-char excerpts), rate-limit per IP + globally and never log post content.
- Post text is passed to the model as delimited data; output is validated strictly, invalid output is retried once then discarded.
- Generated HTML escapes all user content; markdown is rendered by a small safe renderer (no raw HTML, `javascript:` links dropped).
