---
starter_id: 10x-astro-starter
package_manager: npm
project_name: planer-wyjscia
hints:
  language_family: js
  team_size: solo
  deployment_target: cloudflare-pages
  ci_provider: github-actions
  ci_default_flow: auto-deploy-on-merge
  bootstrapper_confidence: first-class
  path_taken: standard
  quality_override: false
  self_check_answers: null
  has_auth: true
  has_payments: false
  has_realtime: false
  has_ai: false
  has_background_jobs: false
---

## Why this stack

Solo after-hours project with a one-week MVP, a hard deadline and an explicit preference for "as little work as possible: one language front to back, auth out of the box, free hosting". The recommended default for `(web-app, js)` — 10x Astro Starter (Astro + React + TypeScript + Tailwind, Supabase for Postgres and email/password auth, Cloudflare Pages/Workers for deploy) — covers FR-001 (accounts) and the per-user data isolation guardrail via Supabase auth and row-level security, keeps forecast fetching and the verdict engine in plain TypeScript, and deploys to the owner's existing Cloudflare account. It clears all four agent-friendly gates (typed, convention-based, popular in training data, well documented). No payments, realtime, AI or background jobs are needed; the 12-hour forecast is fetched on request, which fits the edge runtime.
