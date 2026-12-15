# AI usage, quota and monitoring

## AI calls per typical site

Per site with N candidate articles (after rule filters):

- 1 taxonomy call (sample ≤ 150 posts)
- ⌈N / 50⌉ classification calls
- balance rule: for each topic above `TOPIC_MAX_SHARE` (max 3): 1 split call + ⌈members / 50⌉ classification calls

| Channel | Candidates | Calls (approx.) |
| --- | --- | --- |
| Small | 300 | 1 + 6 + ~8 = **15** |
| Medium (fixture, 670) | 670 | 1 + 14 + ~8 = **23** (measured: 8 topics, largest 17.8 %) |
| Large | 1,500 | 1 + 30 + ~12 = **~43** |

## How many sites per day

Gemini 3.1 Flash Lite free tier (checked in AI Studio → Rate limit): **15 RPM, 250K TPM, 500 requests/day**,
shared by every key in the same Google project. So:

- `AI_GLOBAL_CALLS_PER_DAY` is set to **450** (spec default 1200 would exceed the model's own free cap).
- ≈ 450 / 23 ≈ **~19 medium sites per day**, or ~10 sites of 1,500 posts.
- `AI_CALLS_PER_IP_PER_DAY=80` ≈ two large sites per visitor per day.
- When the shared quota is gone the UI offers the visitor's own free Gemini key (browser → Google directly).

Note: the 15 RPM limit means several visitors at the same minute may hit Gemini's own 429; they see the same
"limit finished" panel and can retry or use their own key.

## Monitoring

- Our counters: Upstash console → Data Browser, keys `ai:global:<YYYY-MM-DD>` and `ai:ip:<day>:<hash>` (TTL 48 h).
- Gemini side: https://aistudio.google.com/rate-limit (per model, per project) and the Usage page.
- Errors: Vercel project → Logs (routes return only error codes; post content is never logged).
