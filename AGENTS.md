# Repository Guidelines — Planer wyjścia na wodę

## Critical rules (read first)

- **Verdict safety:** an hour with missing or incomplete forecast data must never produce "płyniemy". Changing any verdict threshold or rule requires updating `src/lib/verdict/*.test.ts` in the same change.
- **Data attribution:** every view that shows forecast data must display "Dane: Open-Meteo.com (CC BY 4.0)".
- **Per-user isolation:** every new table gets RLS with per-operation policies scoped to `auth.uid()`; never query user data with a service-role key.
- **Units:** the domain works in Beaufort (thresholds) and knots (display). Convert at the forecast-client boundary, never inside UI components.

## Domain map

- Glossary: @context/domain/glossary.md — use its terms when naming anything in code, plans or tests.
- Repo map: `context/map/repo-map.md`; model-vs-code gaps: `context/domain/01-domain-distillation.md`.
- Product docs: @context/foundation/prd.md (business rule in `## Business Logic`), stack: @context/foundation/tech-stack.md.
- Verdict engine: `src/lib/verdict/` — pure TypeScript, no imports from Astro, React or Supabase.
- Outing assessment: `src/lib/outing/` turns sailor, boat, water body and forecast into 12 verdicts; `src/lib/services/outing.ts` loads the inputs. Pages only draw the result.
- Forecast client: `src/lib/forecast/` — the only place that talks to Open-Meteo (`wind_speed_10m`, `wind_gusts_10m`, `wind_direction_10m`, 12 hours).
- Sailors, boats, water bodies: Supabase tables, migrations in `supabase/migrations/`.

## Testing

- Risk map, rollout phases and quality gates: @context/foundation/test-plan.md — check it before adding or changing tests.

- Unit tests: Vitest, colocated as `*.test.ts`; run `npm test`.
- E2E: Playwright in `e2e/`; Open-Meteo responses are always stubbed, never called for real.

## Commit style

Short subject prefixed with the lesson or area, e.g. `M2: silnik werdyktu`; add `Co-Authored-By` when an agent wrote the change.

## Commands

- `npm run dev` — start dev server (Cloudflare workerd runtime)
- `npm run build` — production build (SSR via `@astrojs/cloudflare`)
- `npm run preview` — preview production build
- `npm run lint` — ESLint with type-checked rules
- `npm run lint:fix` — auto-fix lint issues
- `npm run format` — Prettier (includes prettier-plugin-astro + prettier-plugin-tailwindcss)
- `npm run smoke` — dependency-free auth-flow smoke test (`scripts/smoke.mjs`) against a running server, `BASE_URL` env (default `http://localhost:4321`). Run after dependency upgrades; CI runs it against the production preview with a local Supabase.

Pre-commit hooks: husky + lint-staged runs `eslint --fix` on `*.{ts,tsx,astro}` and `prettier --write` on `*.{json,css,md}`.

## Architecture

**Astro 7 SSR app** with React 19 islands, Tailwind 4, Supabase auth, and shadcn/ui components. Deployed to Cloudflare Workers.

### Rendering mode

Full server-side rendering (`output: "server"` in astro.config.mjs). All pages are server-rendered by default. API routes must export `const prerender = false`.

### Auth flow

- `src/lib/supabase.ts` — creates a Supabase SSR client using `@supabase/ssr` with cookie-based sessions. Uses `astro:env/server` for `SUPABASE_URL` and `SUPABASE_KEY` (server-only secrets declared in astro.config.mjs `env.schema`).
- `src/middleware.ts` — runs on every request, resolves the current user, attaches to `context.locals.user`. Redirects unauthenticated users away from routes listed in `PROTECTED_ROUTES`.
- API endpoints: `src/pages/api/auth/{signin,signup,signout}.ts`
- Auth pages: `src/pages/auth/{signin,signup,confirm-email}.astro`
- Protected page example: `src/pages/dashboard.astro`

### Key conventions

- **Path alias**: `@/*` maps to `./src/*` (tsconfig paths).
- **Astro components** for static content/layout; **React components** only when interactivity is needed.
- **Tailwind class merging**: use the `cn()` helper from `@/lib/utils` (clsx + tailwind-merge) for conditional/merged class names. Do not concatenate class strings manually.
- **shadcn/ui**: components live in `src/components/ui/`, "new-york" style variant. Install new ones with `npx shadcn@latest add [name]`.
- **API routes**: use uppercase `GET`, `POST` exports; validate input with zod.
- **Supabase migrations**: `supabase/migrations/` using naming format `YYYYMMDDHHmmss_short_description.sql`. Always enable RLS on new tables with granular per-operation, per-role policies.
- **React**: no Next.js directives ("use client" etc.). Extract hooks to `src/components/hooks/`.
- **Services/helpers** go in `src/lib/` (or `src/lib/services/` for extracted business logic).
- **Shared types** (entities, DTOs) go in `src/types.ts`.

### Environment

- Node.js v26.13.0 (see `.nvmrc`)
- Env vars: `SUPABASE_URL`, `SUPABASE_KEY` (copy `.env.example` to `.env` for Node, or `.dev.vars` for Cloudflare local dev)
- Local Supabase: `npx supabase start` (requires Docker)
- Cloudflare local dev: secrets go in `.dev.vars` (gitignored)
- Deploy: `npx wrangler deploy` (requires Cloudflare account + `wrangler` auth)

## CI

GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, `astro check`, unit tests, build, smoke and e2e (local Supabase, stubbed forecast) on every push and PR to `main`, and deploys to Cloudflare Workers after a merge. It reads `SUPABASE_URL` and `SUPABASE_KEY` from repository variables and `CLOUDFLARE_API_TOKEN` from secrets.

`.github/workflows/review.yml` runs a code review agent (`ai-reviewer/`) on every PR to `main`: it comments, sets `ai-cr:passed` or `ai-cr:failed`, and fails the check on a `fail` verdict. Add the `ai-cr:review` label to run it again. The reviewer runs from `main`, so changes to `ai-reviewer/` or its action take effect after the merge. It needs the `CLAUDE_CODE_OAUTH_TOKEN` secret.
