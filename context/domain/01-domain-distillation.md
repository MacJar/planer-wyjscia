---
title: "Destylacja domeny: Planer wyjścia na wodę"
created: 2026-12-31
type: domain-distillation
commit: 7992769
---

# Destylacja domeny

Źródła: `context/foundation/prd.md`, `tech-stack.md`, `AGENTS.md` i kod w `src/` oraz `supabase/migrations/`. Skróty: PRD = `context/foundation/prd.md`, migracja = `supabase/migrations/20261231060000_sailors_boats_water_bodies.sql`.

## 1. Ubiquitous Language

| ID   | Pojęcie             | Znaczenie                                                                      | Źródło                       | W kodzie                                                                                                         |
| ---- | ------------------- | ------------------------------------------------------------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| T-01 | Werdykt             | odpowiedź na jedną godzinę: płyniemy, płyniemy z refem, zostajemy, brak danych | PRD:113                      | `Verdict`, `src/lib/verdict/types.ts`                                                                            |
| T-02 | Powód               | jedno zdanie wyjaśniające werdykt                                              | PRD:57                       | `reason` w `HourVerdict`                                                                                         |
| T-03 | Próg żeglarza       | najsilniejszy wiatr i porywy, które żeglarz akceptuje                          | PRD:115                      | `SailorThresholds`                                                                                               |
| T-04 | Limit łodzi         | górna granica **średniego** wiatru dla łodzi                                   | PRD §Open Questions, 3       | `Boat.maxWindBft`                                                                                                |
| T-05 | Możliwość refowania | czy łódź może zmniejszyć żagiel; bez niej żółty staje się czerwony             | PRD:117                      | `Boat.canReef`                                                                                                   |
| T-06 | Porywistość         | porywy ponad 50% silniejsze od średniego wiatru, także przy ciszy              | PRD:117 i §Open Questions, 4 | `gusty` w `verdict.ts:51`                                                                                        |
| T-07 | Sektor „od lądu"    | kierunki, z których wiatr spycha od brzegu                                     | PRD:67                       | `offshoreSector`                                                                                                 |
| T-08 | Akwen               | miejsce pływania: jezioro albo morze                                           | PRD, FR-004                  | `WaterBody`                                                                                                      |
| T-09 | Godzina prognozy    | średni wiatr, porywy i kierunek na jedną godzinę                               | PRD:115                      | `ForecastHour`                                                                                                   |
| T-10 | Ocena wyjścia       | werdykty na 12 godzin dla jednej łodzi i akwenu                                | PRD:53                       | **BRAK w kodzie**; szukano `outing`, `outlook`, `assessment`, `plan` w `src/`; składa ją `dashboard.astro:12-30` |

**Słowa o kilku znaczeniach**

- **B-01 „maks. wiatr":** w profilu to próg człowieka, w łodzi to limit sprzętu. Kolumna w obu tabelach nazywa się `max_wind_bft`. Granica: _żeglarz_ i _łódź_.
- **B-02 „typ":** w łodzi to opis bez wpływu na werdykt, w akwenie to rodzaj wody.
- **B-03 „brak danych":** dla godziny oznacza niekompletny pomiar, dla ekranu awarię całej prognozy. Granica: _ocena_ i _pobranie prognozy_.

## 2. Subdomeny

| Obszar                          | Klasa      | Uzasadnienie                                                                                     |
| ------------------------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| Reguła werdyktu i ocena wyjścia | **Core**   | PRD:24 — wartość leży w przełożeniu prognozy na werdykt dla konkretnego żeglarza, łodzi i akwenu |
| Progi, łodzie, akweny           | Supporting | wejścia reguły; bez niej są zwykłym rejestrem                                                    |
| Pobranie prognozy               | Supporting | PRD §Non-Goals: brak własnego modelu                                                             |
| Konta i logowanie               | Generic    | gotowa usługa Supabase Auth                                                                      |

## 3. Kandydaci na agregaty i niezmienniki

| ID   | Kandydat      | Niezmiennik                                                                               | Status          | Dowód i luka                                                                                                             |
| ---- | ------------- | ----------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| R-01 | Ocena wyjścia | „płyniemy" powstaje tylko z kompletu: progi żeglarza, łódź, akwen, pełna godzina prognozy | **deklarowany** | silnik pilnuje godziny (`verdict.ts:28-36`), a kompletu wejść pilnuje rozproszony kod w `sailing.ts` i `dashboard.astro` |
| R-02 | Ocena wyjścia | każda z 12 godzin ma werdykt albo „brak danych"                                           | **ignorowany**  | `openMeteo.ts:34` zwraca tyle godzin, ile przyszło                                                                       |
| R-03 | Łódź          | bez refu nie ma werdyktu „płyniemy z refem"                                               | egzekwowany     | `verdict.ts:57-61`, testy                                                                                                |
| R-04 | Akwen         | sektor ma oba kierunki albo żadnego                                                       | egzekwowany     | migracja:33 i `forms.ts`                                                                                                 |
| R-05 | Dane żeglarza | nikt nie widzi cudzych danych                                                             | egzekwowany     | 12 polityk RLS, e2e dla łodzi                                                                                            |
| R-06 | Akwen         | akwen morski chroni przed wiatrem od lądu                                                 | **deklarowany** | działa tylko, gdy żeglarz poda sektor (`verdict.ts:47`)                                                                  |

## 4. Rozjazdy model a kod

| ID   | Dokument mówi                                            | Kod robi                                                                                   | Dowód                                   | Naprawić       |
| ---- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------- | -------------- |
| D-01 | godzina bez danych ma status „brak danych" (PRD:75)      | godziny, których prognoza nie objęła, znikają z paska                                      | `openMeteo.ts:34`, `dashboard.astro:30` | kod            |
| D-02 | reguła wiatru od lądu dotyczy akwenu typu morze (PRD:67) | silnik nie czyta typu; działa także dla jeziora z sektorem, a dla morza bez sektora milczy | `verdict.ts:47`                         | decyzja (Q-01) |
| D-03 | werdykt dla wybranej łodzi i akwenu (PRD:52)             | nieznany wybór w adresie daje werdykt dla pierwszej pozycji z listy                        | `dashboard.astro:14-15`                 | kod            |
| D-04 | żeglarz może edytować łodzie (PRD, FR-003)               | edycja nieistniejącej łodzi kończy się komunikatem „Zapisano"                              | `boats.astro:22-24`                     | kod            |
| D-05 | przeliczanie jednostek nigdy w UI (`AGENTS.md:8`)        | ekran sam liczy skalę Beauforta                                                            | `dashboard.astro:45`                    | kod            |
| D-06 | wspólne typy w `src/types.ts` (`AGENTS.md:66`)           | pliku nie ma; typy żyją przy modułach                                                      | `src/lib/verdict/types.ts`              | decyzja (Q-02) |

**Zamknięte tego samego dnia (PR #4):** błąd odczytu profilu dawał progi domyślne, a wiatr 0 kn wyłączał porywistość. PRD doprecyzowano: limit łodzi nie obejmuje porywów.

**Zamknięte refaktorem oceny wyjścia (PR #15-#17):** T-10 ma nazwę w kodzie, a D-01, D-03, R-01 i R-02 są egzekwowane w `src/lib/outing/outing.ts` i `src/lib/services/outing.ts`. Tabele powyżej opisują stan sprzed zmiany.

## 5. Ranking

1. **Ocena wyjścia (R-01, R-02, D-01, D-03)** — rdzeń produktu, a pojęcie nie ma nawet nazwy w kodzie. _Gotowe, gdy:_ test z prognozą na 5 godzin daje 7 godzin „brak danych", a `rg "fetchForecast|verdictsForForecast" src/pages` nic nie zwraca.
2. **Akwen morski (R-06, D-02)** — właściciel zostawił regułę bez zmian. _Gotowe:_ test akwenu morskiego bez sektora opisuje ustalone zachowanie.
3. **Zapis danych żeglarza (D-04)** — _gotowe, gdy:_ zapis usuniętej łodzi pokazuje błąd.

## Pytania

- **Q-01, rozstrzygnięte 2026-12-31:** akwen morski bez sektora działa jak dziś (PRD §Open Questions, 5). D-02 i R-06 są świadomym ograniczeniem.
- **Q-02 (właściciel repo):** czy `src/types.ts` ma powstać, czy usunąć ten punkt z `AGENTS.md`? Odblokowuje D-06.
