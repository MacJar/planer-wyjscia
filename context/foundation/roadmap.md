---
project: "Planer wyjścia na wodę"
version: 1
status: active
created: 2026-12-31
updated: 2026-12-31
prd_version: 1
main_goal: speed
top_blocker: time
milestone_id: first-trusted-verdict
milestone_seq: 1
milestone_status: open
---

# Roadmap: Planer wyjścia na wodę

> Źródła: `context/foundation/prd.md` (v1), `context/foundation/tech-stack.md` i przegląd kodu.
> Dokument edytujemy w miejscu; następny kamień milowy jest jego kontynuacją.
> Plastry (pionowe wycinki produktu) są ułożone według zależności. Spisem treści jest tabela „At a glance".

**Uwaga o kolejności powstania.** Roadmapa została spisana 2026-12-31, po scaleniu modułów 1-3, a nie przed implementacją. Statusy `done` wynikają z historii repozytorium: każdy wskazuje pull request, który dowiózł dany plaster. Ramy (cel, bloker) wynikają z PRD; nie było osobnego wywiadu.

## Milestone

**M-1: Pierwszy werdykt, któremu można zaufać** — Status: open

- **Intent:** żeglarz zakłada konto, opisuje siebie, łódź i akwen, po czym dostaje werdykt na 12 godzin, który przy braku danych nigdy nie jest zielony.
- **Source materials:** `context/foundation/prd.md` (v1)
- **Done when:** wszystkie pozycje F-NN i S-NN poniżej mają status `done`. Warunek jest spełniony; kamień milowy zamyka właściciel razem z wyborem następnego.
- **Scope anchors:** FR-001 – FR-006, US-01 – US-04

## Vision recap

Żeglarz rekreacyjny sam przekłada liczby z kilku prognoz na decyzję, czy wypłynąć, i łatwo przeoczy porywy albo wiatr od lądu. Produkt robi to za niego i dopasowuje wynik do jego progów, łodzi i akwenu. Ta jedna cecha odróżnia go od ogólnego serwisu pogodowego, który każdemu pokazuje to samo.

## North star

**S-04: żeglarz widzi werdykt na 12 godzin z powodem** — jeśli ten plaster działa, sprawdza się główne założenie PRD (US-01 i pierwsze kryterium sukcesu).

> „North star" to najmniejszy pełny przepływ, którego dowiezienie potwierdza sens produktu. Stoi tak wcześnie, jak pozwalają zależności, bo reszta ma znaczenie tylko wtedy, gdy on działa.

## At a glance

| ID   | Change ID              | Outcome (user can …)                                              | Prerequisites    | PRD refs                                   | Status |
| ---- | ---------------------- | ----------------------------------------------------------------- | ---------------- | ------------------------------------------ | ------ |
| F-01 | verdict-engine         | (foundation) reguła werdyktu działa jako czysta funkcja z testami | —                | US-02, US-03, US-04, FR-006                | done   |
| S-01 | sailor-account         | założyć konto, potwierdzić e-mail i zalogować się                 | —                | FR-001                                     | done   |
| S-02 | sailor-profile         | ustawić poziom doświadczenia i własne progi                       | S-01             | FR-002                                     | done   |
| S-03 | boats-and-water-bodies | dodać, zmienić i usunąć łodzie oraz akweny                        | S-01             | FR-003, FR-004                             | done   |
| S-04 | twelve-hour-verdict    | zobaczyć prognozę i werdykt na 12 godzin z powodem                | F-01, S-02, S-03 | FR-005, FR-006, US-01, US-02, US-03, US-04 | done   |

## Streams

| Stream | Theme            | Chain                    | Note                                                       |
| ------ | ---------------- | ------------------------ | ---------------------------------------------------------- |
| A      | Reguła i werdykt | `F-01` → `S-04`          | Najkrótsza droga do gwiazdy przewodniej.                   |
| B      | Dane żeglarza    | `S-01` → `S-02` → `S-03` | Łączy się ze strumieniem A w `S-04`, który potrzebuje obu. |

## Baseline

Stan kodu na 2026-12-31.

- **Frontend:** present — Astro 7 SSR, React 19 tylko w formularzach logowania (`src/components/auth/`), Tailwind 4.
- **Backend / API:** present — endpointy logowania w `src/pages/api/auth/`; zapis profilu, łodzi i akwenów w samych stronach (`src/pages/*.astro`).
- **Data:** present — Supabase Postgres, trzy tabele z RLS (`supabase/migrations/20261231060000_sailors_boats_water_bodies.sql`).
- **Auth:** present — Supabase Auth, sesja w ciasteczkach, ochrona tras w `src/middleware.ts`.
- **Deploy / infra:** present — Cloudflare Workers, wdrożenie po scaleniu do `main` (`.github/workflows/ci.yml`).
- **Observability:** partial — logi Workers włączone (`wrangler.jsonc`), błędy prognozy są logowane; brak alertów i metryk.

## Foundations

### F-01: Silnik werdyktu

- **Outcome:** (foundation) reguła biznesowa z PRD działa jako czysta funkcja bez zależności od frameworka i bazy.
- **Change ID:** verdict-engine
- **PRD refs:** US-02, US-03, US-04, FR-006
- **Unlocks:** S-04; tani test granic progów bez przeglądarki i bazy
- **Prerequisites:** —
- **Parallel with:** S-01, S-02, S-03
- **Blockers:** —
- **Unknowns:** —
- **Risk:** błąd w regule daje fałszywe „płyniemy", więc reguła powstała i została przetestowana przed ekranami.
- **Status:** done

## Slices

### S-01: Konto żeglarza

- **Outcome:** żeglarz może założyć konto, potwierdzić adres e-mail i zalogować się.
- **Change ID:** sailor-account
- **PRD refs:** FR-001
- **Prerequisites:** —
- **Parallel with:** F-01
- **Blockers:** —
- **Unknowns:**
  - Czy limit wysyłki maili wbudowany w Supabase wystarczy, gdy zaprosisz kilku znajomych naraz? — Owner: user. Block: no.
- **Risk:** kod działa w CI bez potwierdzania adresu, a produkcja go wymaga; plaster zamknęła dopiero prawdziwa rejestracja na produkcji.
- **Status:** done

### S-02: Profil i progi

- **Outcome:** żeglarz może wybrać poziom doświadczenia i nadpisać progi wiatru oraz porywów.
- **Change ID:** sailor-profile
- **PRD refs:** FR-002
- **Prerequisites:** S-01
- **Parallel with:** S-03, F-01
- **Blockers:** —
- **Unknowns:** —
- **Risk:** cichy powrót do progów domyślnych przy błędzie odczytu mógł poluzować werdykt; poprawione w PR #4.
- **Status:** done

### S-03: Łodzie i akweny

- **Outcome:** żeglarz może dodać, przejrzeć, zmienić i usunąć swoje łodzie oraz akweny.
- **Change ID:** boats-and-water-bodies
- **PRD refs:** FR-003, FR-004
- **Prerequisites:** S-01
- **Parallel with:** S-02, F-01
- **Blockers:** —
- **Unknowns:** —
- **Risk:** dane różnych żeglarzy leżą w tych samych tabelach, więc izolacja opiera się na RLS i ma własny test e2e.
- **Status:** done

### S-04: Werdykt na 12 godzin

- **Outcome:** żeglarz może wybrać łódź i akwen i zobaczyć prognozę oraz werdykt z powodem dla każdej z 12 godzin.
- **Change ID:** twelve-hour-verdict
- **PRD refs:** FR-005, FR-006, US-01, US-02, US-03, US-04
- **Prerequisites:** F-01, S-02, S-03
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** prognoza pochodzi z zewnętrznego API; awaria ma dać „brak danych", nigdy zielony werdykt.
- **Status:** done

## Backlog Handoff

| Roadmap ID | Change ID              | Suggested issue title               | Ready for `/10x-plan` | Notes                                                  |
| ---------- | ---------------------- | ----------------------------------- | --------------------- | ------------------------------------------------------ |
| F-01       | verdict-engine         | Silnik werdyktu z testami granic    | no                    | Dowiezione, PR #1                                      |
| S-01       | sailor-account         | Rejestracja z potwierdzeniem e-mail | no                    | Dowiezione, PR #4; rejestracja na produkcji 2026-12-31 |
| S-02       | sailor-profile         | Profil żeglarza i progi             | no                    | Dowiezione, PR #2                                      |
| S-03       | boats-and-water-bodies | Łodzie i akweny                     | no                    | Dowiezione, PR #2                                      |
| S-04       | twelve-hour-verdict    | Ekran „Dziś na wodzie"              | no                    | Dowiezione, PR #2                                      |

## Open Roadmap Questions

1. **Czy następny kamień milowy to ocena odbytych wyjść (FR-008), czy przełącznik jednostek (FR-007)?** — Owner: user. Block: następny kamień milowy.

## Parked

- **Przełącznik węzły / Beaufort (FR-007)** — Why parked: nice-to-have w PRD; ekran pokazuje obie jednostki.
- **Ocena wyjścia i korekta progów (FR-008)** — Why parked: nice-to-have w PRD, po MVP.
- **Powiadomienia i alerty** — Why parked: PRD §Non-Goals.
- **Mapa i wybór akwenu na mapie** — Why parked: PRD §Non-Goals.
- **Natywna aplikacja mobilna** — Why parked: PRD §Non-Goals.
- **Pływy, fale i prądy** — Why parked: PRD §Non-Goals.
- **Własny model prognozy** — Why parked: PRD §Non-Goals.

## Milestone History

## Done

Plastry dowiezione przed powstaniem roadmapy nie mają folderów w `context/archive/`; dowodem są scalone pull requesty.

- **F-01: silnik werdyktu** — PR #1, testy w `src/lib/verdict/verdict.test.ts`.
- **S-01: konto żeglarza** — PR #4; pierwsza rejestracja z potwierdzeniem e-mail na produkcji 2026-12-31.
- **S-02: profil i progi** — PR #2, poprawka odczytu w PR #4, test w `e2e/full-flow.spec.ts`.
- **S-03: łodzie i akweny** — PR #2, test w `e2e/full-flow.spec.ts`.
- **S-04: werdykt na 12 godzin** — PR #2, testy w `e2e/verdict.spec.ts` i `e2e/full-flow.spec.ts`.
