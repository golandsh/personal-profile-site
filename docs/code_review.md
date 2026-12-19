# Code Review: personal-profile-site

- **Date:** 2026-12-19
- **Reviewed:** branch `introducing-claude` at `8853460`, whole repository (app, components, data, API, libraries, tests, config, dependencies)
- **Criteria:** `CLAUDE.md`, `GEMINI.md`, and the `code-review`, `security-audit` and `unit-testing` skills in `.agents/skills/`
- **Verdict: CHANGES_REQUESTED.** No Critical findings. 5 High, 11 Medium, 15 Low.

## Summary

The foundations are good. There is no `any`, input is validated at the boundaries, secrets stay on the server, model output is never rendered as HTML, and the content pages are data-driven. The main problems are in how the Digital Twin chat behaves when something goes wrong:

1. One temporary provider error removes the chat for the rest of the visit.
2. Ordinary Gemini rate limiting can be reported to visitors as "Shlomi … is just cheap".
3. The per-IP rate limit can be bypassed with a single request header.
4. The 404 and error pages are unreadable in light mode.
5. The server logs nothing, so none of the chat failures above would be visible to you.

## Remediation status (2026-12-19)

All High findings and 10 of 11 Medium findings are fixed in the working tree. **M4 is still open.** The findings below describe the code as it was before these fixes.

| ID | Status | What changed |
| :--- | :--- | :--- |
| H1 | Fixed | 502 and 504 keep the chat open with Retry. Only 503 hides it |
| H2 | Fixed | Quota IDs are read from the error. Only daily limits, 402 and explicit credit messages count as exhausted |
| H3 | Fixed | `cf-connecting-ip` is ignored |
| H4 | Fixed | The 404 and error pages use theme variables |
| H5 | Fixed | One JSON log line per failure, without messages or chat content |
| M1 | Fixed | Fonts are self-hosted in `src/app/fonts`, with their licences |
| M2 | Fixed | Availability is a shared store, also updated by the error boundary |
| M3 | Fixed | The global limit counts valid requests only |
| M4 | **Open** | Needs a spending cap in the Gemini console. A shared limit needs an external store or Vercel firewall rule |
| M5 | Fixed | Replies and history entries are capped at 6,000 characters |
| M6 | Fixed | Trimmed history always starts with a user message |
| M7 | Fixed | Cut-off replies are marked, blocked replies return 422, and the token limit is 2,048 |
| M8 | Fixed | A visitor disconnect cancels the provider call. Vercel may need function cancellation enabled |
| M9 | Fixed | Light-mode buttons are 5.36:1, and the counter uses `--ink-warning` |
| M10 | Fixed | `pnpm audit` reports no known vulnerabilities |
| M11 | Fixed | Added sharing metadata, preview image, icon, robots, sitemap and a CI workflow (not yet run on GitHub) |

Low findings (L1 to L15) were not part of this work.

## Verification results (before the fixes)

| Check | Result |
| :--- | :--- |
| `pnpm typecheck` | Pass |
| `pnpm lint` | Pass |
| `pnpm test` | Pass: 65 tests in 16 files |
| `pnpm build` | **Flaky:** failed on the first run, passed on the second with no code change (M1) |
| `pnpm audit --prod` | No known vulnerabilities |
| `pnpm audit` (including dev) | 7 advisories: 1 critical, 2 high, 3 moderate, 1 low (M10) |
| Secret scan | `.env` is ignored and was never committed. No Gemini or OpenRouter key patterns in git history |
| Headless Chrome, dev server | No console or hydration errors on `/`, `/portfolio`, `/private-life` or the 404 page. No horizontal overflow at 375px on `/` and `/portfolio` |

**Not verified:** live calls to Gemini, n8n or OpenRouter; behaviour on the deployed Vercel site; screen readers; browsers other than Chrome.

**Evidence labels:** *Reproduced* means a temporary test, a local server or a browser showed the behaviour. *Measured* means calculated from the source values. *By reading* means found in the code and not executed.

---

## High

### H1. One temporary error removes the chat until the page is reloaded
`src/components/DigitalTwinChat.tsx:246-256` · By reading; the existing test at `DigitalTwinChat.test.tsx:337` asserts this behaviour

Any 502, 503 or 504 sets `isAvailable` to false, closes the panel and hides every chat button. Nothing sets it back to true. The server uses these statuses for recoverable cases:

- a timeout (504, "Please try again")
- an empty model reply (502, "Please try rephrasing your question")
- a brief upstream fault (502)

The visitor never sees those messages. The chat and the conversation disappear without explanation.

**Action:** Show the error and the existing Retry button for 502 and 504. Hide the widget only for 503 (not configured), or after several consecutive failures. Update the test to match.

### H2. Ordinary rate limiting can trigger the "just cheap" reply
`src/lib/gemini.ts:62-87, 161-172` · Reproduced with a constructed error payload

`isCreditsExhaustedError` runs before the 429 check and matches the text "exceeded your current quota", "billing" or "credit". Gemini is known to use the "exceeded your current quota… billing details" wording for short per-minute limits too. A payload with that wording and a `GenerateRequestsPerMinute…` quota ID was classified as `credits-exhausted`.

A recruiter could then see "Shlomi either forgot to top up the funds or he is just cheap 😄" as a normal 200 reply, when waiting a few seconds would have worked. The reply also joins the history sent with the next question.

**Action:** Parse the structured error. Treat per-minute quota IDs, or a short `retryDelay`, as `rate-limited`. Keep `credits-exhausted` for 402 and confirmed billing or daily-quota failures. Add a test using a real captured 429 body. Consider a more neutral message for this audience.

### H3. The per-IP rate limit can be bypassed with a spoofed header
`src/lib/rate-limit.ts:107-115` · Reproduced locally

`extractClientKey` trusts `cf-connecting-ip` first. The site is deployed on Vercel, and nothing in the repo indicates Cloudflare in front of it, so a client can probably set that header itself. Locally, one IP was blocked after 10 requests. With a different `cf-connecting-ip` each time, the same IP kept going until the global limit of 40 per minute was used up.

One script can therefore block the chat for everyone, or spend model quota at the global rate.

**Action:** Remove `cf-connecting-ip`, or trust it only behind an explicit setting. On Vercel, use `x-vercel-forwarded-for` or `x-real-ip`. Confirm on a preview deployment. See also M3 and M4.

### H4. The 404 and error pages are unreadable in light mode
`src/app/not-found.tsx:8-28`, `src/app/error.tsx:17-38` · Reproduced for the 404 page in Chrome; contrast measured

Both pages hard-code dark-theme colours instead of the theme variables, which also breaks a `CLAUDE.md` rule. On the light background:

| Text | Contrast | WCAG AA minimum |
| :--- | :--- | :--- |
| Heading (`slate-50`) | 1.02:1 | 3:1 |
| Body (`slate-300`) | 1.40:1 | 4.5:1 |
| Badge (`cyan-200`, badge tint ignored) | 1.17:1 | 4.5:1 |

**Action:** Use `--ink-*`, `--surface-*` and `--accent-*`, as the other pages do.

### H5. Server failures are never logged
`src/app/api/digital-twin/route.ts:268-281`, `src/lib/{gemini,n8n,openrouter}.ts`, `src/app/error.tsx:12`, `src/components/DigitalTwinBoundary.tsx:30` · By reading

There is no logging anywhere in `src`. Provider errors are replaced with safe messages, which is right for visitors, but the original status and cause are discarded. An expired key, a retired model name and an outage all look the same, and combined with H1 the chat simply vanishes.

**Action:** Log one structured line per failure on the server: provider, error code, upstream status, duration. Attach the original error as `cause`. Never log keys or message content.

---

## Medium

### M1. The production build depends on Google Fonts responding normally
`src/app/layout.tsx:2-34` · Failure observed once; cause found by reading

The first build crashed in Next's font loader with `Cannot read properties of null (reading '1')`. That line extracts a file extension from each font URL, so Google must have returned a URL without one. The next build passed, and 36 sampled stylesheets were normal, so this is intermittent.

**Action:** Commit the three `woff2` font families and load them with `next/font/local`.

### M2. "Ask My Digital Twin" can reappear as a dead button
`src/components/OpenDigitalTwinButton.tsx:33-57` · Reproduced

Unavailability is announced once, as an event. A button that mounts later misses it and defaults to visible. Example: load `/portfolio` while the chat is unavailable, then go to the home page. The button shows and does nothing. A crash caught by `DigitalTwinBoundary` has the same effect, because it announces nothing.

**Action:** Keep the last known availability in a small module-level store read with `useSyncExternalStore`, and set it to unavailable from the error boundary too.

### M3. Invalid requests use up everyone's quota
`src/app/api/digital-twin/route.ts:167-190` · Reproduced

The global counter increases before the content type, size and body are checked. Requests that could never reach the model still count towards the shared 40 per minute.

**Action:** Keep the per-IP check first, and move the global check to after validation.

### M4. Rate limits are not shared between server instances
`src/lib/digital-twin-rate-limit.ts` · By reading

Counters live in process memory. On Vercel each instance has its own and they reset on cold start, so "global" means "per instance". This is documented in `CLAUDE.md`, but it is the only spending control in the code.

**Action:** Set a hard budget or quota cap in the Gemini console now. If traffic justifies it, move the counters to a shared store or use Vercel's firewall rate limiting.

### M5. A very long reply breaks every follow-up question
`src/lib/digital-twin-types.ts:18-43`, `src/lib/digital-twin-schema.ts:39-49` · Reproduced

The API rejects assistant messages over 6,000 characters, but nothing limits reply length and the client's trimming checks only the total. After one such reply, each follow-up fails with "Please enter a valid question (up to 1,000 characters)" until the chat is reset or the long reply drops out of the history. n8n replies have no limit, and OpenRouter's 1,500 tokens can come close.

**Action:** Cap each assistant message in `trimConversationHistory`, and cap replies on the server.

### M6. Trimmed history can start with an assistant message
`src/lib/digital-twin-types.ts:23` · Trimming reproduced; provider reaction not tested

From the ninth question, `slice(-16)` drops the first user message and leaves an assistant message first. Some model APIs reject or mishandle this.

**Action:** After trimming, drop leading assistant messages. Add a 17-message test.

### M7. Truncated and blocked Gemini replies are not recognised
`src/lib/gemini.ts:124-142` · By reading

The finish reason is ignored, so a reply cut off at `maxOutputTokens: 1000` looks complete, and a safety block becomes a generic "empty response" that triggers H1. If the configured model counts thinking tokens against that limit, truncated or empty replies become more likely.

**Action:** Read `finishReason`, handle `MAX_TOKENS` and `SAFETY` explicitly, and review the token limit and thinking settings for the configured model.

### M8. Cancelled chats keep running on the server
`src/app/api/digital-twin/route.ts:228-254` · By reading

Reset aborts the browser request, but `request.signal` is not passed to the providers. The model call continues and holds one of four concurrency slots for up to 25 seconds (35 for n8n).

**Action:** Combine `request.signal` with the timeout using `AbortSignal.any`, and treat a client abort separately from a timeout.

### M9. Primary buttons miss the contrast minimum in light mode
`src/app/globals.css:36-38`, `src/components/DigitalTwinChat.tsx:569` · Measured

- White on `--accent-solid` (`#0891b2`) is 3.68:1; 4.5:1 is required at these text sizes. It affects "Explore Career Journey", the contact email button and others.
- The `text-amber-500` character counter is 1.96:1.

**Action:** Use `#0e7490` (5.36:1) for the light `--accent-solid` with a darker hover colour. Add a warning colour variable for the counter.

### M10. Development dependencies have known vulnerabilities
`package.json` · Reproduced with `pnpm audit`

`cross-spawn` 7.0.6 (1 critical, 2 high; Windows only, through ESLint), `vitest` and `@vitest/mocker` 3.2.7 (3 moderate), `minimatch` 11.0.9 (1 low). None ship to production, so practical risk is small.

**Action:** Override `cross-spawn` to `>=7.1.1` and `minimatch` to `>=11.0.10` in `pnpm-workspace.yaml`. Upgrade Vitest to `>=4.1.12` as a separate change, since it is a major version.

### M11. Shared links have no preview, and there is no CI
`src/app/layout.tsx:36-53`, repository root · Reproduced for the missing metadata and files

- There is no `metadataBase`, Open Graph or Twitter metadata. `/favicon.ico`, `/robots.txt` and `/sitemap.xml` return 404. This matters for a profile shared on LinkedIn.
- There is no `.github` workflow, so the checks required by `CLAUDE.md` rely on being run by hand.

**Action:** Add the metadata plus `icon`, `opengraph-image`, `robots.ts` and `sitemap.ts`. Add a workflow that runs typecheck, lint, test and build on pull requests.

---

## Low

| ID | Location | Issue | Action |
| :--- | :--- | :--- | :--- |
| L1 | `src/lib/n8n.ts:193`, `route.ts:105-107` | The n8n auth error sends "Check N8N_WEBHOOK_SECRET" to the browser | Return a generic message and log the detail |
| L2 | `health/route.ts:49`, `n8n.ts:116-122` | With n8n, each health request makes an outbound call with no rate limit. 401 and 403 count as healthy although chat would fail | Cache the result for about 30 seconds and treat 401/403 as unavailable |
| L3 | `health/route.ts:19-32` | Gemini health only checks that a key exists, so an invalid key looks healthy | Accept and document, or record recent auth failures |
| L4 | `src/lib/env.ts:20-26` | `startsWith("http://localhost")` also accepts `http://localhost.example.com` | Compare the parsed `hostname` |
| L5 | `src/lib/env.ts:54-72` | A misspelled `LLM_PROVIDER` is silently ignored | Validate with a Zod enum and log or fail clearly |
| L6 | `src/components/ThemeToggle.tsx:77-96` | If `localStorage` is blocked, the theme changes once and cannot change back (reproduced) | Base the toggle on current state, not storage |
| L7 | `src/app/layout.tsx:56, 78` | Duplicate `color-scheme` meta tags, three after hydration with a stored theme (reproduced). It works because the script and CSS tolerate it | Keep one source and retest theme switching |
| L8 | `DigitalTwinChat.tsx:167-171` | Escape in an open project dialog also closes the chat | Ignore the key when a modal dialog is open |
| L9 | `DigitalTwinChat.tsx:155-160` | When a reply arrives, focus jumps to the text box even if the visitor has moved elsewhere | Refocus only if focus is still in the panel or on `body` |
| L10 | `next.config.ts:7` | The CSP allows inline scripts. No HTML injection path was found, so this is defence in depth | Accept and document, or use hashes or nonces |
| L11 | `digital-twin-prompt.ts:55`, `digital-twin-types.ts:80`, `profile.ts:16, 25` | The chat says "20 years" while the page says "10+ YRS". The suggested question asks how he "built and scaled" the Kyiv team; the profile says "helped build" | Agree on one wording and derive it from `profile.ts` |
| L12 | `DigitalTwinChat.tsx:434-438`, `HeroSection.tsx:118-124`, `SiteFooter.tsx:19` | Greeting, focus tags and copyright year are hard-coded in components, against the data-driven rule | Move the content to `src/data` |
| L13 | `portfolio.ts`, `PortfolioCard.tsx:174, 281`, `private-life/page.tsx` | Visitors see internal wording such as "Dossier Queued" and "Case Study Slot · Ready for Live Link". All 11 projects are "upcoming", and the main menu links to an unfinished page | Reword for visitors and hide Private Life until it has content |
| L14 | Various | Unused: `eslint-config-next`, `assertSafeHref` and `isSafeHref` (tests only), `ChatRoleSchema`, `DigitalTwinRequest`, `.dossier-card-grid`. `.idea/` is committed. `.env.example` omits the n8n and OpenRouter variables | Remove the unused items, untrack `.idea/`, complete `.env.example` |
| L15 | `DigitalTwinChat.tsx:343`, `SiteFooter.tsx` | At the bottom of the page the fixed chat button covers the GitHub and LinkedIn footer links (seen in Chrome at 1200px wide) | Add bottom padding to the footer, or move the button when the footer is visible |

## Test gaps

The suite is strongly typed and covers API validation and chat interaction well. Missing or misleading:

1. Availability after navigation (M2), and recovery after a temporary error (H1).
2. Realistic Gemini 429 bodies (H2). The current rate-limit test uses a simplified "Quota exceeded" message.
3. Header spoofing (H3). `rate-limit.test.ts` currently asserts the trusted-header order.
4. History limits: replies over 6,000 characters and 17 or more messages (M5, M6).
5. No direct tests for `env.ts`, `DigitalTwinBoundary`, `error.tsx` or `not-found.tsx`.
6. `gemini.test.ts:64` checks six failure modes in one test, so the first failure hides the rest.
7. `openrouter.test.ts:48` names a Gemma model, but the code uses Nemotron.

## What works well

- Strict typing throughout, with exhaustive `switch` checks and type guards instead of casts.
- Request bodies are size-limited while streaming, then validated with Zod.
- Server-only modules are marked as such, and error messages to visitors do not include raw upstream errors.
- Chat replies render as plain React nodes, so injected HTML stays text.
- Good accessibility basics: skip link, focus return, live regions, reduced-motion support, native dialogs.

---

## Action plan

### 1. Fix first: chat reliability and abuse
- [x] H1: keep the chat open on 502 and 504, with Retry
- [x] H2: separate rate limiting from exhausted credits
- [x] H3: stop trusting `cf-connecting-ip`
- [x] H4: use theme variables on the 404 and error pages
- [x] H5: add structured server logging
- [ ] M4: set a spending cap in the Gemini console (no code needed)

### 2. Next: correctness and delivery
- [x] M1: self-host the fonts
- [x] M2: share availability state with late-mounting buttons
- [x] M3: apply the global limit after validation
- [x] M5 and M6: fix history trimming
- [x] M7: handle Gemini finish reasons
- [x] M8: cancel provider calls when the visitor disconnects
- [x] M9: fix button and counter contrast
- [x] M11: add CI, then sharing metadata and icons

### 3. Then: maintenance
- [x] M10: patch the development dependencies
- [ ] L1 to L9: small fixes
- [ ] L10: decide on the CSP and record the decision
- [ ] L11 to L13: content consistency and visitor-facing wording
- [ ] L14 and L15: cleanup and footer overlap

Each behaviour fix should come with a test that fails before the change. Run the full verification gate in `CLAUDE.md` after each group.
