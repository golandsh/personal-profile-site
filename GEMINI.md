# Project Guide

Shared guidance for AI coding agents in this repository. `CLAUDE.md` imports this file, so make all changes here.

## Commands

Package manager is **pnpm**.

```sh
pnpm dev                 # Next.js dev server on http://localhost:3000
pnpm build               # Production build
pnpm typecheck           # tsc --noEmit
pnpm lint                # ESLint (flat config in eslint.config.ts)
pnpm test                # Vitest, single run
pnpm test:watch          # Vitest watch mode
pnpm vitest run src/lib/gemini.test.ts          # Single test file
pnpm vitest run -t "partial test name"          # Tests matching a name
```

Tests are colocated as `src/**/*.test.{ts,tsx}` and run in jsdom. `src/test/setup.ts` mocks `server-only` globally, so server modules can be imported in tests. Vitest `globals` is off: import `describe`/`it`/`expect`/`vi` from `vitest` explicitly.

Keep command output short: send long test, build and diff output to a file outside the repo, then read only the relevant part. Always check the command's exit code, not just the output you read.

## Stack & conventions

Next.js 15 App Router, React 19, strict TypeScript, Tailwind CSS v4 (via `@tailwindcss/postcss`), Zod v4, `lucide-react` icons. Path alias `@/*` → `src/*`.

Lint/type rules that will fail CI-style checks:
- `any` is an error. `tsconfig` also enables `noUncheckedIndexedAccess`, so indexed access returns `T | undefined` and must be narrowed.
- Type-only imports must use `import type` / separate type imports (`consistent-type-imports`).
- `@ts-ignore`/`@ts-nocheck` are banned; `@ts-expect-error` needs a description.
- Unused vars error unless prefixed with `_`.
- Code uses `readonly` props/interfaces, `never` exhaustiveness checks in `switch`, and type guards instead of casts. Follow the same patterns.

Agent workflows live in `.agents/skills/` (`unit-testing`, `security-audit`, `code-review`); see the project rules below.

## Architecture

### Content is data-driven
All profile content (career timeline, capabilities, education, metrics, contact info) lives in `src/data/profile.ts`, and portfolio entries in `src/data/portfolio.ts`. Both are validated at module load by Zod schemas in `src/types/profile.ts`, so an invalid edit throws at import time (and in `src/data/profile.test.ts`). Portfolio entries are a discriminated union on `status`: setting an entry to `"live"` requires `liveUrl`/`repoUrl`. Pages (`src/app/page.tsx`, `portfolio/`, `private-life/`) and components only render this data. Edit the data files, not the components, to change content.

### Digital Twin chat (the main moving part)
This is a floating AI chat that answers questions as Shlomi. It is mounted once in `src/app/layout.tsx` inside `DigitalTwinBoundary`, an error boundary that hides only the widget if it crashes.

- **Client** (`DigitalTwinChat.tsx`): calls `GET /api/digital-twin/health` on mount. Availability lives in a module-level store, `src/lib/digital-twin-availability.ts` (`useSyncExternalStore`), so the launcher and every open button hide together, including buttons that mount later. Buttons open the chat through the `open-digital-twin` window event defined in `OpenDigitalTwinButton.tsx`. A 503 hides the chat; 502/504 are temporary and show an error with Retry. The client trims history with `trimConversationHistory` before posting. `DigitalTwinMessageText.tsx` renders replies as plain React nodes (bullets and `**bold**` only). Never use `dangerouslySetInnerHTML`.
- **API route** (`src/app/api/digital-twin/route.ts`, Node runtime) runs these checks in order: reject `sec-fetch-site: cross-site` → per-IP rate limit → require `application/json` → bounded body read (`MAX_REQUEST_BODY_BYTES`) → Zod validation → global rate limit (valid requests only) → concurrency slot → provider call. Each provider has its own error class with a `code` (extending `ProviderError`), which maps to HTTP statuses through one exhaustive switch (`mapProviderError`). The Gemini `credits-exhausted` error returns a static fallback reply with status 200. Providers combine a timeout with `request.signal` through `request-deadline.ts`. Failures are logged as one JSON line by `digital-twin-log.ts`; never log error messages or chat content there.
- **Providers** (`src/lib/`): `gemini.ts` (direct `@google/genai`, the default), `openrouter.ts`, and `n8n.ts` (webhook). `env.ts` selects one through `getActiveLlmProvider()`: an explicit `LLM_PROVIDER` wins, otherwise `CHAT_MODEL_API_KEY` means gemini, otherwise `N8N_WEBHOOK_URL` means n8n. The default is gemini. Adding a provider means updating `LlmProvider`, the `requestReply` and `mapProviderError` switches in the route, and the health route.
- **Prompt** (`src/lib/digital-twin-prompt.ts`): the system prompt is generated from `PROFILE` and `PORTFOLIO_PROJECTS`, so content edits automatically update what the twin knows.
- **Limits**: `digital-twin-types.ts` holds the shared constants and type guards and is safe to import on the client. `digital-twin-schema.ts` (Zod, `server-only`) builds the request schema from them. Rate and concurrency limiters (`rate-limit.ts`, `concurrency.ts`, configured in `digital-twin-rate-limit.ts`) keep their state in process memory.

Server-only modules (`env.ts`, `gemini.ts`, the schema, the prompt, the limiters) import `"server-only"`. Keep secrets out of client components and never use the `NEXT_PUBLIC_` prefix for them.

### Environment
See `.env.example`. `CHAT_MODEL_API_KEY` (Gemini) is required for chat. Optional: `CHAT_MODEL_NAME` (default in `env.ts`), `LLM_PROVIDER`, `OPENROUTER_API_KEY`/`OPENROUTER_SITE_URL`, `N8N_WEBHOOK_URL`/`N8N_WEBHOOK_SECRET` (must be https, or localhost), and `SITE_URL` (canonical and social-preview origin; defaults to the Vercel production domain). Deployed on Vercel.

### Security headers & theming
- `next.config.ts` sets a strict CSP (`connect-src 'self'`, no external scripts or images) plus other security headers. Any new external asset or client-side fetch origin must be added there. Provider calls happen server-side, so they are not affected.
- Light and dark mode use CSS `light-dark()` tokens in `src/app/globals.css` (e.g. `--surface-*`, `--ink-*`, `--accent-*`), driven by `<meta name="color-scheme">`. `ThemeToggle` stores an override in `localStorage["color-scheme"]`, and an inline script in `layout.tsx` applies it before hydration. Use these CSS variables for colors instead of hard-coded Tailwind palette colors so both themes keep working.

<!-- imported-from: gemini:project:instructions -->
# Project Rules & Engineering Standards

## 1. Tech Stack

- **Framework**: Next.js (App Router) with React.
- **Language**: TypeScript only for all application, config (`next.config.ts`), and test code. Do not write plain `.js`/`.jsx` source files.
- **Compiler Strictness**: `tsconfig.json` must enable `"strict": true`, `"noImplicitAny": true`, `"noUncheckedIndexedAccess": true`, and `"noFallthroughCasesInSwitch": true`.

## 2. Strict Type Safety (Zero `any` Policy)

- **Never use `any`** — explicit (`: any`, `<any>`, `as any`) or implicit. Enforce `@typescript-eslint/no-explicit-any: "error"` in ESLint.
- **Never silence the type checker** with `@ts-ignore` or `@ts-nocheck`. If `@ts-expect-error` is ever unavoidable (e.g., broken third-party types), document the exact reason on the same line.
- **Validate at every boundary**: Type untrusted or external data (API payloads, URL params, `JSON.parse`, environment variables, third-party responses) as `unknown` and narrow with type guards or a runtime schema validator (e.g., Zod).
- **Avoid unsafe type assertions**: Do not cast away errors with `as SomeType` unless narrowed first. Prefer `satisfies`, discriminated unions, generics, and `readonly` types.
- **Explicit public contracts**: Declare explicit prop types, return types on exported functions/Route Handlers/Server Actions, and typed error results.
- **Strongly typed tests**: Test code and mocks follow the exact same no-`any` rule. Use typed factories and `Partial<T>` builders instead of `as any`.

## 3. Workspace Skills & Subagent Verification

This repository includes three specialized skills under `.agents/skills/`:

| Skill | Path | Responsibility |
| :--- | :--- | :--- |
| `unit-testing` | `.agents/skills/unit-testing/SKILL.md` | Unit/component test design, edge cases, typed mocks, and test execution |
| `security-audit` | `.agents/skills/security-audit/SKILL.md` | Secrets, RSC/Server Action boundaries, validation, XSS/injection, headers |
| `code-review` | `.agents/skills/code-review/SKILL.md` | Strict typing audit, Next.js/React patterns, readability, accessibility |

### Execution Mode: Direct vs. Single-Skill Subagents

Before finalizing changes, decide how to apply these skills:

1. **Direct execution** — Read and execute the relevant skill(s) directly when the change is small, localized (e.g., 1–2 files), and low-risk.
2. **Single-skill subagent verification (Preferred for non-trivial work)** — For new features, multi-file changes, auth/data/API logic, or final pre-delivery checks, spawn **dedicated subagents where each subagent owns exactly one skill**:
   - **Unit Testing Subagent** (`unit-testing` only): Reviews/writes unit tests for the changed files, runs the test suite, and reports gaps or failures.
   - **Security Audit Subagent** (`security-audit` only): Audits the changed files and config strictly for security issues and reports findings by severity.
   - **Code Review Subagent** (`code-review` only): Reviews the diff strictly for type safety, architecture, Next.js best practices, and maintainability.
   - Run independent verification subagents in parallel when possible. Provide each subagent with the changed file paths, its single assigned skill path, and a clear verdict format.
   - Consolidate all subagent reports, fix every blocking issue, and re-verify after fixes.

## 4. Never Assume Completeness

Never claim a task is complete based on reading code or assuming a build will pass. Every change must be **proven to work, tested, and secured** before reporting done.

### Mandatory Verification Gate

Run and verify all applicable checks before completing any code task:

1. **Type-check**: Run `tsc --noEmit` — must exit `0` with zero errors.
2. **Lint**: Run the project linter — must exit `0` with zero errors (including zero `any` violations).
3. **Unit & Component Tests**: Run the test suite — all existing and newly added tests must pass.
4. **Build**: Run `next build` — production build must succeed without errors.
5. **Security Check**: Apply the `security-audit` skill (directly or via subagent) — zero unresolved Critical/High findings.
6. **Code Review**: Apply the `code-review` skill (directly or via subagent) — zero unresolved blockers.
7. **Runtime Verification**: For UI, routing, or API changes, verify actual rendered/runtime behavior (no console errors, hydration mismatches, or broken routes).

If any check cannot be executed (e.g., missing tool or uninitialized scaffolding), explicitly state what was **not** verified and why. Never imply an unrun check passed.
