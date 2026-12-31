# Lessons Learned

## Check for symlinks before editing agent rule files

**Context:** Agent rule files at the repo root (`AGENTS.md`, `CLAUDE.md`), especially right after scaffolding from a starter.

**Problem:** The starter shipped `AGENTS.md` as a symlink to `CLAUDE.md`. Writing project rules to `AGENTS.md` and then rewriting `CLAUDE.md` overwrote the same file and lost the rules (2026-12-31, M1L4).

**Rule:** Before editing `AGENTS.md` or `CLAUDE.md`, run `ls -la` on both; if one is a symlink, replace it with a real file first and keep `CLAUDE.md` as a thin `@AGENTS.md` import.

**Applies to:** implement, impl-review

## A failed read is not an empty result

**Context:** Services in `src/lib/services/` that read thresholds, boats or water bodies, and anything that feeds the verdict.

**Problem:** `getProfile` ignored the Supabase `error` and fell back to beginner thresholds. A sailor with stricter own thresholds could have seen "płyniemy" for an hour above their limit (2026-12-31, PR #4).

**Rule:** Check `error` before `data`. When an input of the verdict cannot be read, stop and tell the sailor; never substitute a default.

**Applies to:** plan, implement, impl-review

## Test auth against production settings, not only local ones

**Context:** Sign-up and any flow that depends on Supabase Auth settings.

**Problem:** Local Supabase signs users in without e-mail confirmation, so CI was green while the app had no page to receive the production confirmation link (2026-12-31, PR #4).

**Rule:** For every auth change, list the settings that differ between `supabase/config.toml` and the hosted project, and walk the real flow on production once after the deploy.

**Applies to:** plan, implement
