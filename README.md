# Shlomi Goland — Personal Profile Site

Enterprise-meets-edgy personal profile website built with **Next.js (App Router)**, **strict TypeScript (zero `any`)**, **Tailwind CSS**, and **Vitest**.

## Commands

```sh
pnpm install       # Install dependencies
pnpm dev           # Start local dev server on http://localhost:3000
pnpm build         # Production build
pnpm start         # Serve production build on http://localhost:3000
pnpm typecheck     # tsc --noEmit
pnpm lint          # ESLint (zero-any enforced)
pnpm test          # Vitest unit & component suite
```

## Structure

- [`src/data/profile.ts`](./src/data/profile.ts) — Zod-validated profile, career timeline, skills, and education data.
- [`src/data/portfolio.ts`](./src/data/portfolio.ts) — Future-ready portfolio registry; switch an entry's `status` to `"live"` and add `liveUrl` / `repoUrl` to publish links.
- [`src/app/page.tsx`](./src/app/page.tsx) — Main profile (`About`, `Career`, `Stack`, `Portfolio`, `Contact`).
- [`src/app/portfolio/page.tsx`](./src/app/portfolio/page.tsx) — Dedicated filterable portfolio archive.
- [`src/app/api/digital-twin/route.ts`](./src/app/api/digital-twin/route.ts) — Server-only Gemini chat endpoint (`@google/genai`) powering the floating Digital Twin concierge.
- [`src/app/api/profile/route.ts`](./src/app/api/profile/route.ts) — Parameterless public REST API returning career details, stack, portfolio, and contact info.
- [`src/app/api/mcp/route.ts`](./src/app/api/mcp/route.ts) — Stateless Streamable HTTP MCP server exposing profile tools and resources backed by `GET /api/profile`.
- [`GEMINI.md`](./GEMINI.md) & [`.agents/skills/`](./.agents/skills/) — Engineering rules and single-skill verification workflows (`unit-testing`, `security-audit`, `code-review`).

## Public Profile API & MCP Server

Use these endpoints to let external applications or AI agents read verified profile data (career details, stack, portfolio, and contact info).

| Interface | Local URL | Production URL |
| :--- | :--- | :--- |
| **Profile REST API (`GET`)** | `http://localhost:3000/api/profile` | `https://personal-profile-site-eight.vercel.app/api/profile` |
| **MCP Server (`POST`, Streamable HTTP)** | `http://localhost:3000/api/mcp` | `https://personal-profile-site-eight.vercel.app/api/mcp` |

### Profile REST API

`GET /api/profile` takes **no parameters** and returns JSON with top-level keys: `profile`, `contact`, `career`, `stack`, and `portfolio`.

```sh
curl http://localhost:3000/api/profile
```

### MCP Server

The MCP server uses the stateless **Streamable HTTP** transport (`POST /api/mcp`, JSON-RPC 2.0) and fetches its data directly from `GET /api/profile` (using `SITE_URL`, or `VERCEL_PROJECT_PRODUCTION_URL` on Vercel, defaulting to `http://localhost:3000`).

**Available Tools (all accept no arguments):**

- `get_profile_data` — Full profile dossier (`profile`, `contact`, `career`, `stack`, `portfolio`).
- `get_career_details` — Career timeline, metrics, architectural pillars, and education.
- `get_portfolio` — Portfolio projects, impact summaries, architecture highlights, and stacks.
- `get_tech_stack` — Technical capabilities and stack grouped by domain.
- `get_contact_info` — Email, LinkedIn, GitHub, location, and availability status.

**Available Resource:**

- `profile://shlomi-goland/dossier` (`application/json`) — Complete profile payload from `GET /api/profile`.

**Example MCP Client Configuration:**

```json
{
  "mcpServers": {
    "shlomi-goland-profile": {
      "url": "https://personal-profile-site-eight.vercel.app/api/mcp"
    }
  }
}
```

Use `http://localhost:3000/api/mcp` while running `pnpm dev`.

## Environment

Local secrets live in `.env` (gitignored). Set `CHAT_MODEL_API_KEY` in `.env` (and in Vercel Environment Variables) for the Digital Twin AI chat. Optionally set `SITE_URL` to the public origin used in canonical and social-preview links; it defaults to the Vercel production domain. Never expose private secrets via `NEXT_PUBLIC_`.
