# Code Review (OpenCode): personal-profile-site

- **Date:** 2026-12-19
- **Reviewed:** branch `introducing-claude` at `4a5045c`, whole repository (app, components, data, API, libraries, tests, config, CI, dependencies)
- **Criteria:** `CLAUDE.md`, `GEMINI.md`, and the `code-review`, `security-audit` and `unit-testing` skills in `.agents/skills/`
- **Verdict: APPROVE with follow-ups.** No blockers, no Critical or High findings. 5 Medium, 14 Low.

## Summary

This is a re-review after the fixes recorded in `docs/code_review.md`. All previously reported High findings and 10 of 11 Medium findings are verified fixed in the code and tests; M4 (shared rate limits / spending cap) remains open as expected since it needs an external store or provider-side setting.

The core is solid: strict TypeScript with zero `any`, runtime validation at the API boundary, secrets kept server-side with `server-only`, model output rendered as plain React nodes, typed provider errors with generic visitor messages, structured failure logging without message content or keys, self-hosted fonts, shared availability state, request cancellation, CI, sharing metadata and a clean dependency audit.

The remaining findings are mostly operational hardening, visitor-facing polish and maintenance:

1. Rate limits are still per server instance and there is no provider spending cap (prior M4, highest residual risk).
2. The out-of-credits fallback reply is still the "just cheap" joke shown to recruiters.
3. Health checks report false positives for bad Gemini/OpenRouter keys and for auth-rejecting n8n webhooks, and the n8n probe is uncached and rate-limit-free.
4. Any 503 — including n8n auth errors — permanently hides the chat for the rest of the visit.
5. Portfolio and Private Life still expose internal placeholder wording.

## Verification results

| Check | Result |
| :--- | :--- |
| `pnpm typecheck` | Pass (0 errors) |
| `pnpm lint` | Pass (0 errors) |
| `pnpm test` | Pass: 95 tests in 20 files |
| `pnpm build` | Pass: production build, 10 routes generated |
| `pnpm audit` / `pnpm audit --audit-level high` | No known vulnerabilities |
| Secret scan | `.env` untracked and never committed; no Gemini/OpenRouter key patterns or private keys in tracked files |
| Runtime smoke test (`next start`, port 3100) | `/`, `/portfolio`, `/private-life` → 200; unknown route → 404; `/robots.txt`, `/sitemap.xml`, `/api/digital-twin/health`, `/icon.svg`, `/opengraph-image`, `/images/shlomi-profile.jpg` → 200 with expected content types |
| API smoke test | Invalid POST body → 400 with safe message; `Sec-Fetch-Site: cross-site` → 403; security headers present on `/` |
| Metadata inspection (curl) | Canonical, description, Open Graph image and Twitter card/title/description present |

**Not verified:** live calls to Gemini, OpenRouter or n8n (external services and quota were intentionally not exercised); Vercel deployment behaviour (per-instance rate limits, trusted headers, HSTS at edge); contrast and screen-reader checks in a real browser (prior review measured these); `pnpm audit` results beyond the registry state at review time.

**Evidence labels:** *Reproduced* = observed with the built server or tests. *Measured* = counted in source. *By reading* = identified in source and not executed.

## Status of prior review findings

| Prior ID | Status | Notes |
| :--- | :--- | :--- |
| H1 Temporary error hid chat | Verified fixed | 502/504 keep chat open with Retry; 503 hides. Tested in `DigitalTwinChat.test.tsx` |
| H2 Rate limit vs credits | Verified fixed | Structured quota IDs and per-day check; realistic 429 payload tests in `gemini.test.ts` |
| H3 Spoofable `cf-connecting-ip` | Verified fixed | Ignored; Vercel/real-IP headers preferred, rightmost XFF fallback. Tested |
| H4 Light-mode 404/error contrast | Verified fixed | Both pages use `--ink-*`, `--surface-*`, `--accent-*` |
| H5 No server logging | Verified fixed | One JSON line per failure with provider, code, upstream status, duration, cause name; no content or keys. Tested |
| M1 Google Fonts build flake | Verified fixed | Fonts and licences committed under `src/app/fonts`, loaded with `next/font/local` |
| M2 Dead open button after navigation | Verified fixed | Shared `useSyncExternalStore` store; boundary and 503 update it. Tested |
| M3 Invalid requests consumed global quota | Verified fixed | Per-IP → content type/size/parse/schema → global → concurrency. Tested |
| M4 Rate limits not shared | **Still open** | See Medium 1 |
| M5 Long reply broke follow-ups | Verified fixed | Replies clamped to 6,000 chars client and server; assistant schema limit. Tested |
| M6 History started with assistant | Verified fixed | Trimming drops leading assistant turns; 17-message test added |
| M7 Truncated/blocked Gemini replies | Verified fixed | `finishReason`, `promptFeedback`, `MAX_TOKENS` notice and 422 mapping. Tested |
| M8 Cancelled chats kept running | Verified fixed | Request signal combined with timeout via `AbortSignal.any`; tested for all providers |
| M9 Button/counter contrast | Verified fixed | Theme variables re-tuned; `--ink-warning` added |
| M10 Dev dependency advisories | Verified fixed | Overrides in `pnpm-workspace.yaml`; `pnpm audit` clean |
| M11 Sharing metadata and CI | Mostly fixed | Metadata, icon, OG image, robots, sitemap and CI exist; see Low 6 for residual Twitter/social gaps |
| L1–L15 | Mostly open | Several addressed incidentally (M-prefixed fixes); remaining items confirmed or expanded below |

---

## Medium

### 1. Rate limits and concurrency are still per instance, with no provider spending cap
`src/lib/digital-twin-rate-limit.ts:6-19`, `src/lib/rate-limit.ts:32`, `src/lib/concurrency.ts:16` · By reading (prior M4)

Counters and the 4-slot concurrency limiter live in process memory. On Vercel each function instance has its own counters and cold starts reset them, so "40 per minute global" is really per instance. This is the only cost/abuse control in the code, and the chat is a public unauthenticated endpoint that can spend provider quota.

**Action:** Set a hard budget/spend cap in the Gemini (and OpenRouter) console now. Before significant traffic, move counters to a shared store (e.g. Upstash Redis) or put a Vercel WAF rate-limit rule in front of `/api/digital-twin`. Consider requiring a lightweight proof-of-human or session token if abuse appears.

### 2. The out-of-credits fallback reply is unprofessional for a recruiter-facing site
`src/lib/gemini.ts:18-19`, `src/app/api/digital-twin/route.ts:60-72` · By reading (part of prior H2 action)

`OUT_OF_CREDITS_STATIC_REPLY` still reads: "Shlomi either forgot to top up the funds or he is just cheap 😄". It is returned as a normal 200 assistant reply and is then kept in conversation history. The classification logic that triggers it is now sound, but the copy itself undermines the professional presentation and was explicitly called out in the prior action.

**Action:** Replace with a neutral, on-brand message, e.g. "The Digital Twin is temporarily unavailable right now. Please reach Shlomi directly at golandsh@gmail.com or via LinkedIn." Keep the internal `code: "credits-exhausted"` diagnostic and log it.

### 3. Health checks produce false positives and n8n probing is uncached
`src/app/api/digital-twin/health/route.ts:19-47`, `src/lib/n8n.ts:108-137`, `src/lib/n8n.ts:194-199`, `src/app/api/digital-twin/route.ts:116-120` · By reading

- Gemini and OpenRouter health only check that an API key string exists, so a revoked or mistyped key reports `available: true`; the launcher appears and every question fails with 502.
- `checkN8nHealth` treats 401/403 as healthy, but chat requests with those statuses fail as `auth-error`, mapped to 503.
- Every health request when using n8n makes an uncached outbound GET to the webhook, with no rate limit on the health endpoint, so page visits and junk traffic amplify requests to n8n/ngrok.
- The n8n `auth-error` message `"Digital Twin webhook authorization failed. Check N8N_WEBHOOK_SECRET."` is returned to visitors, leaking an internal env var name and giving them no useful action (prior L1).

**Action:** Treat 401/403 as unhealthy in `checkN8nHealth`; cache the health result for ~30 seconds (per instance is fine) and rate-limit the health route; return a generic visitor message for `auth-error` while logging the detail; accept and document key-presence-only checks for Gemini/OpenRouter, or track recent auth failures to downgrade health.

### 4. A transient or non-configuration 503 permanently hides the chat
`src/components/DigitalTwinChat.tsx:247-254` · By reading (residual of prior H1/M2)

The client treats any 503 as "not configured": it closes the panel and sets shared availability to false for the rest of the visit. But 503 can also come from an n8n auth failure (above), a platform/proxy error, or a temporary overload. Health check failures (`!response.ok`) have the same permanent effect, and availability is never re-probed.

**Action:** Reserve the permanent hide for an explicit "not configured" signal (e.g. a distinct error code in the body, or fix the n8n mapping so only missing keys/config produce 503). For transient failures show the error with Retry, and optionally re-run the health probe on a later navigation or after a cooldown.

### 5. Visitor-facing placeholder and internal wording remains
`src/data/portfolio.ts:34, 54, 74, ...`, `src/components/PortfolioCard.tsx:174, 278-282, 308-316`, `src/components/SiteHeader.tsx:20`, `src/components/SiteFooter.tsx:41-43`, `src/app/private-life/page.tsx` · Reproduced by reading; runtime pages return 200

Portfolio cards display "Dossier Queued", "Private Repo · Demo Slot Ready", "Case Study Slot · Ready for Live Link", "Future Portfolio Link Slot" and "Architecture Brief" on an otherwise polished site. The primary navigation links to a Private Life page whose only content is "Under Construction" (and it is indexable while excluded from the sitemap).

**Action:** Replace internal pipeline wording with visitor-facing copy (e.g. "Write-up coming soon", "Details available on request"), or omit the status badge for upcoming items. Hide the Private Life nav link until it has content, or mark the page `robots: { index: false }` and rename the copy.

---

## Low

| ID | Location | Issue | Action |
| :--- | :--- | :--- | :--- |
| L1 | `src/data/profile.ts:16, 25`, `src/lib/digital-twin-prompt.ts:55`, `src/lib/digital-twin-types.ts:100`, `src/data/profile.ts:185` | Content inconsistencies remain: "Over a decade", "10+ YRS", hard-coded "20 YEARS, 2006–2026" in the system prompt, and suggested prompt "build and scale the Kyiv team" vs profile "Helped build" (prior L11). Also violates the data-driven rule for the prompt | Derive year span from `PROFILE.career` and use one consistent phrasing everywhere |
| L2 | `src/components/DigitalTwinChat.tsx:432-436`, `src/components/HeroSection.tsx:118-124`, `src/components/SiteFooter.tsx:19`, section headings | Hard-coded copy/tags/copyright year in components (prior L12) | Move to `src/data/profile.ts`; derive or centralize the year |
| L3 | `src/app/layout.tsx:60-66, 83` | Two `<meta name="color-scheme">` tags are emitted on every page (confirmed via curl) and the init script only updates the first (prior L7) | Keep `viewport.colorScheme` or the explicit meta, not both |
| L4 | `src/components/ThemeToggle.tsx:77-96` | Toggle derives current state from `localStorage`; where storage throws (restricted contexts), every click recomputes from system scheme and cannot switch back (prior L6) | Compute from React `override ?? systemScheme`; persist best-effort only |
| L5 | `src/components/DigitalTwinChat.tsx:163-178` | Global Escape listener closes the chat even while a portfolio `<dialog>` modal is open; SiteHeader's Escape can also fire simultaneously (prior L8) | Ignore Escape when a `dialog[open]` exists or when the event was already handled/defaultPrevented |
| L6 | `src/components/DigitalTwinChat.tsx:156-161` | Focus jumps back to the textarea when a reply arrives even if the visitor moved focus elsewhere (prior L9) | Refocus only if focus is in the panel or on `body` |
| L7 | `src/components/DigitalTwinChat.tsx:341`, `src/components/SiteFooter.tsx:7` | Fixed launcher can overlap footer links at the bottom-right (prior L15) | Reserve bottom/right space in the footer or hide the launcher while the footer is visible |
| L8 | `next.config.ts:22-34` | `Strict-Transport-Security` is missing from `securityHeaders` (required by the security-audit checklist; prior L10 only covered CSP `'unsafe-inline'`) | Add HSTS once the custom domain is HTTPS-only, e.g. `max-age=63072000; includeSubDomains; preload`, and record the CSP inline-script decision |
| L9 | `src/app/api/digital-twin/health/route.ts`, `src/app/layout.tsx` metadata | Sharing metadata is close but not complete: `twitter:card=summary_large_image` has no `twitter:image` emitted (curl shows only `og:image`), and there is no `og:url` | Add `twitter.images` or `src/app/twitter-image.tsx`, and `openGraph.url`; optionally `lastModified` in sitemap |
| L10 | `src/lib/openrouter.ts:40-62, 224-247` | OpenRouter ignores `finish_reason`; replies cut off at `max_tokens: 1500` are returned as complete, unlike Gemini's truncation notice | Add `finish_reason` to the response schema and append the same notice on `length`; consider aligning token budget |
| L11 | `src/components/DigitalTwinChat.tsx:99-127, 233-240` | Neither the client chat fetch nor the health fetch has a client-side timeout; a stalled connection leaves the spinner running until the proxy terminates | Add an AbortController timeout (~45–50s) with a clear error, and a short health timeout |
| L12 | `src/lib/n8n.ts:43-67, 176-183` | n8n flattens history and the latest question into one prompt string with `User:`/`Assistant:`/`Current Question:` labels and no escaping; a visitor can embed newline-delimited delimiter text. Impact is limited (no tools/secrets, system prompt guardrails) | Escape or strip delimiter-like lines, or pass structured messages the workflow format expects |
| L13 | `src/lib/env.ts:16-26, 54-72` | `HttpsOrLocalUrlSchema` uses `startsWith("http://localhost")` (accepts `http://localhost.evil.com`, rejects `[::1]`); a misspelled `LLM_PROVIDER` is silently ignored instead of failing clearly (prior L4/L5) | Validate the parsed `hostname` against an allowlist; parse `LLM_PROVIDER` with a Zod enum and fail or log clearly |
| L14 | `src/lib/safe-url.ts:52`, `src/lib/digital-twin-schema.ts:25, 79`, `src/app/globals.css:274`, `package.json`, `.idea/` | Dead/unused items remain: `assertSafeHref` and `isSafeHref` (tests only), `ChatRoleSchema`, `DigitalTwinRequest`, `.dossier-card-grid`, `eslint-config-next` (flat config uses `@next/eslint-plugin-next`), tracked `.idea/` files (prior L14). `.env.example` still omits `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`, `OPENROUTER_API_KEY`, `OPENROUTER_SITE_URL` | Remove or use the unused symbols/config; `git rm -r --cached .idea` and add it to `.gitignore`; complete `.env.example` and README provider docs |

### Additional maintainability notes

- `src/components/CareerTimeline.tsx:15-20` hard-codes filter options and `src/components/PortfolioArchive.tsx:9-15` hard-codes domain filters separately from `CareerFocusSchema` / `PortfolioDomainSchema` (`src/types/profile.ts:10-14, 98-103`). Adding an enum value compiles but silently omits its filter. Derive filters from the schema options with a label map.
- `src/app/opengraph-image.tsx` and a few UI accents (`selection:bg-cyan-400/30`, rose/amber error/badge tints, the Private Life icon) use hard-coded Tailwind palette colours. Acceptable for the generated OG image and decorative accents, but confirm they hold up in both themes if touched later.
- `README.md` still describes only the Gemini provider and omits OpenRouter/n8n environment variables, even though the code and `CLAUDE.md` support three providers.

## Test gaps

The suite is strongly typed (zero `any`), uses accessible queries, resets env/mocks and covers most failure paths. Remaining gaps or misleading items:

1. `src/lib/openrouter.test.ts:49` still names `google/gemma-4-26b-a4b-it:free`, while the code and assertions use `DIGITAL_TWIN_MODEL` (`nvidia/nemotron-3-ultra-550b-a55b:free`). Rename the test and consider asserting the constant's literal value.
2. `src/lib/gemini.test.ts:120` bundles five failure modes into one test, so the first failure masks the rest; split into separate cases (prior gap).
3. `src/lib/env.test.ts` only tests `getSiteUrl`; add cases for `getActiveLlmProvider` (invalid `LLM_PROVIDER`, precedence), `getGeminiEnv` default/explicit model, `getOpenRouterEnv` invalid `OPENROUTER_SITE_URL`, and `getN8nEnv` hostname edge cases.
4. `checkN8nHealth` has no tests for 401/403 behavior or caching; the health route has no test for auth-failure and no test that repeated calls are cached.
5. Add client tests for: health fetch network failure hiding the widget, Escape while a project dialog is open, focus preservation when a reply arrives after focus moved, and the new client timeout if added.
6. No direct tests for `not-found.tsx`, `robots.ts`, `sitemap.ts`, `opengraph-image.tsx`, or `ThemeToggle` with blocked `localStorage`.
7. `DigitalTwinChat.test.tsx` correctly resets the shared availability store in `beforeEach`; keep doing this if more test files use the store.

## What works well

- Strict typing throughout: zero `any`, exhaustive `switch` checks, type guards and Zod validation at the API boundary, explicit public return types.
- Secrets stay server-side: `server-only` on provider/env/log/schema modules, no `NEXT_PUBLIC_` secrets, `.env` untracked and absent from history.
- Safe rendering: chat replies and profile content render as React nodes; no `dangerouslySetInnerHTML`; external links validated and opened with `noopener noreferrer`.
- Request pipeline ordering is sound: cross-site rejection → per-IP limit → content type → declared and streamed byte limit → JSON/schema validation → abort check → global limit → concurrency slot → provider call → release in `finally`.
- Error handling and diagnostics: typed provider errors, visitor-safe messages, structured single-line server logs without content or keys, client disconnect cancellation across all providers.
- Accessibility basics: skip link, semantic landmarks, labelled controls, live regions, reduced-motion support, native dialogs, visible focus styles, plus labelled 44px+ touch targets.
- Verification gate is real and reproducible: typecheck, lint, 95 tests, production build and dependency audit all pass; CI enforces the same checks.

## Recommended action plan

### 1. Before promoting the site publicly
- [ ] M1 (this review): Set a spending cap in the Gemini/OpenRouter console; plan shared rate limiting or WAF rule (prior M4).
- [ ] M2: Replace the "just cheap" fallback message with neutral copy.
- [ ] M3: Fix health false positives, cache n8n health, rate-limit the health route, and stop returning `N8N_WEBHOOK_SECRET` wording to visitors.
- [ ] M4: Use 503 only for true "not configured"; keep chat open with Retry for transient failures.
- [ ] M5: Replace placeholder wording and either finish or hide Private Life.

### 2. Then: polish and hardening
- [ ] L1–L3: content consistency, data-driven copy/tags/year, single color-scheme meta.
- [ ] L4–L7: theme toggle without storage, Escape/focus handling, footer overlap.
- [ ] L8–L9: HSTS header, CSP decision, `twitter:image`/`og:url`.
- [ ] L10–L11: OpenRouter truncation handling and client-side timeouts.
- [ ] L12–L14: n8n prompt formatting, env validation, dead code/config cleanup, `.env.example`/README updates.
- [ ] Add the test gaps above with each change, then re-run the full gate (`typecheck`, `lint`, `test`, `build`, `audit`) and a browser smoke test.
