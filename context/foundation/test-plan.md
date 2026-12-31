---
updated: 2026-12-31
sources: [context/foundation/prd.md, context/foundation/tech-stack.md, interview 2026-12-20/31]
---

# Test Plan

## 1. Strategy

The product's value and its biggest danger sit in one place: the per-hour verdict. A wrong "płyniemy" can put a sailor on the water in conditions above their limits, so the verdict engine is defended at the cheapest layer (pure unit tests on boundaries) and once end-to-end, from login to the verdict card, with the external forecast stubbed. Per-user data isolation is enforced in the database (RLS) and checked by the database advisor; CRUD screens get smoke coverage only. Tests must encode the PRD rule, never mirror the implementation.

## 2. Risk Map

| #   | Risk (failure scenario)                                                                             | Impact | Likelihood | Source (evidence — not anchor)                                    |
| --- | --------------------------------------------------------------------------------------------------- | ------ | ---------- | ----------------------------------------------------------------- |
| 1   | Verdict shows "płyniemy" while gusts exceed the sailor's gust threshold or are >50% above mean wind | High   | Medium     | PRD §Business Logic, §Success Criteria (primary #2); interview Q1 |
| 2   | Verdict shows "płyniemy" on offshore wind above the water body's offshore threshold                 | High   | Medium     | PRD US-03; interview Q1                                           |
| 3   | Missing / failed forecast hour renders as "płyniemy" instead of "brak danych"                       | High   | Medium     | PRD US-04, §Guardrails; interview Q1                              |
| 4   | A boat without reefing gets "płyniemy z refem" instead of "zostajemy"                               | High   | Low        | PRD §Business Logic (decision 2026-12-31)                         |
| 5   | A sailor sees or edits another sailor's boats, water bodies or thresholds                           | High   | Low        | PRD §Access Control, §Guardrails                                  |
| 6   | Knots↔Beaufort conversion off by one at a band edge shifts verdicts                                 | Medium | Medium     | PRD §Business Logic (thresholds in °B, forecast in knots)         |

### Risk Response Guidance

| Risk | What would prove protection                                                               | Must challenge                                           | Context `/10x-research` must ground             | Likely cheapest layer | Anti-pattern to avoid                        |
| ---- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- | --------------------- | -------------------------------------------- |
| #1   | Boundary cases just below/at/above the gust threshold and at exactly +50%                 | "gust factor ≥ 1.5 is gusty" (rule says _more than_ 50%) | `src/lib/verdict/verdict.ts`                    | unit                  | copying the production formula into the test |
| #2   | Wind from inside vs outside the offshore sector, including sectors crossing north         | sector check only for `from < to`                        | `isInSector`, water body schema                 | unit                  | single happy-path direction                  |
| #3   | Null speed, gust or direction → "brak danych"; fetch failure → empty list → no green card | "API always returns full arrays"                         | `src/lib/forecast/openMeteo.ts`, dashboard card | unit + e2e            | mocking the engine in e2e                    |
| #4   | Same gusty hour gives "reef" for reefable and "stay" for non-reefable boat                | none                                                     | verdict engine                                  | unit + e2e            | —                                            |
| #5   | Every table has RLS with per-operation policies on `auth.uid()`; advisor returns no lints | "app filters by user_id, so RLS is optional"             | `supabase/migrations/`                          | DB advisor + review   | testing isolation only through the UI        |
| #6   | Table-driven checks on each Beaufort band edge                                            | rounding vs floor                                        | `src/lib/verdict/beaufort.ts`                   | unit                  | —                                            |

## 3. Phased Rollout

| #   | Phase name                | Goal (one line)                                                                                    | Risks covered      | Test types              | Status   | Change folder                                      |
| --- | ------------------------- | -------------------------------------------------------------------------------------------------- | ------------------ | ----------------------- | -------- | -------------------------------------------------- |
| 1   | Verdict engine boundaries | Defend the verdict rule and unit conversion at unit level                                          | #1, #2, #3, #4, #6 | unit                    | complete | — (shipped with M2 engine, PR #1)                  |
| 2   | Critical path e2e         | Login → boat (no reef) + water body → dashboard never shows "płyniemy" with gusty stubbed forecast | #1, #2, #3, #4, #5 | e2e                     | complete | — (`e2e/verdict.spec.ts`, `e2e/full-flow.spec.ts`) |
| 3   | Quality gates in CI       | Lint, typecheck, unit, e2e and agent code review on every PR                                       | cross-cutting      | gates, AI-native review | complete | `ci-cd-code-review`                                |

## 4. Stack

| Layer              | Tool                                        | Version | Notes                                                                                                   |
| ------------------ | ------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| unit + integration | Vitest                                      | 5.x     | colocated `*.test.ts`, `npm test`                                                                       |
| e2e                | Playwright                                  | 1.x     | `e2e/`, Chromium only, local Supabase in CI                                                             |
| API mocking        | local stub server (`e2e/forecast-stub.mjs`) | n/a     | forecast is fetched server-side, so the stub replaces the Open-Meteo base URL via `OPEN_METEO_BASE_URL` |
| DB security        | Supabase advisors                           | n/a     | run after every migration                                                                               |

## 5. Quality Gates

| Gate                                               | Where            | Required?                 | Catches                                          |
| -------------------------------------------------- | ---------------- | ------------------------- | ------------------------------------------------ |
| lint + typecheck                                   | local + CI       | required                  | syntactic / type drift                           |
| unit                                               | local + CI       | required                  | verdict rule regressions                         |
| e2e on critical flow                               | CI on PR         | required after §3 Phase 2 | broken login → verdict path                      |
| agent code review (`.github/workflows/review.yml`) | CI on PR         | recommended               | threshold changes without test changes, RLS gaps |
| Supabase security advisor                          | after migrations | required                  | missing RLS / policies                           |

## 6. Cookbook Patterns

### 6.1 Adding a unit test

Colocate next to the module (`foo.test.ts`), use table-driven `it.each` for boundaries; see `src/lib/verdict/verdict.test.ts`.

### 6.3 Adding an e2e test

Put specs in `e2e/`; never call Open-Meteo — point `OPEN_METEO_BASE_URL` at the stub; create a fresh user per run with a random e-mail.

## 7. What We Deliberately Don't Test

- Open-Meteo forecast accuracy — not our system; we only guarantee missing data is never green.
- Visual snapshots of CRUD screens — low risk, high churn.
- Supabase auth internals — covered by the starter's smoke test.

## 8. Freshness ledger

| Date       | Change                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-31 | Initial plan; Phase 1 complete (24 unit tests).                                                                               |
| 2026-12-31 | Phase 2 complete: full sailor flow, offshore wind and data isolation in e2e. Phase 3 complete: agent code review on every PR. |
