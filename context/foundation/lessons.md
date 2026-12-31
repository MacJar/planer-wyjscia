# Lessons Learned

## Check for symlinks before editing agent rule files

**Context:** Agent rule files at the repo root (`AGENTS.md`, `CLAUDE.md`), especially right after scaffolding from a starter.

**Problem:** The starter shipped `AGENTS.md` as a symlink to `CLAUDE.md`. Writing project rules to `AGENTS.md` and then rewriting `CLAUDE.md` overwrote the same file and lost the rules (2026-12-31, M1L4).

**Rule:** Before editing `AGENTS.md` or `CLAUDE.md`, run `ls -la` on both; if one is a symlink, replace it with a real file first and keep `CLAUDE.md` as a thin `@AGENTS.md` import.

**Applies to:** implement, impl-review
