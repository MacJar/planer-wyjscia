---
artifact: repo-map
generated: 2026-12-31
repo: MacJar/planer-wyjscia
history_window: cała historia, 1 dzień, 11 commitów @ 7992769
graph_coverage: "TypeScript: dependency-cruiser; pliki .astro: importy z grepa; SQL: brak grafu"
---

# Mapa repozytorium: Planer wyjścia na wodę

> Mapa opisuje commit `7992769`. Od tamtej pory droga do werdyktu ma własny moduł (`src/lib/outing/`, PR #14-#17), a nieużywany kod startera usunięto (PR #12).

## TL;DR

Aplikacja przekłada prognozę wiatru na werdykt dla żeglarza, jego łodzi i akwenu. To mała aplikacja Astro SSR (ok. 2 tys. linii w `src`) z bazą Supabase, wdrażana na Cloudflare Workers. Reguła biznesowa siedzi w czystym module `src/lib/verdict/` i jest dobrze przetestowana. Słabszym miejscem jest droga do tej reguły: ekran `dashboard.astro` sam zbiera dane, pobiera prognozę, uruchamia silnik i dobiera kolory. Historia ma jeden dzień, więc mapa mówi więcej o strukturze niż o aktywności.

```mermaid
flowchart LR
  UI[Ekrany .astro] --> S[services/sailing + session]
  UI --> F[forecast/openMeteo]
  UI --> V[verdict/]
  UI -->|zapis wprost| DB[(Supabase + RLS)]
  S --> DB
  F --> OM[Open-Meteo]
  F -. typy .-> V
  S -. typy .-> V
```

## Teren

- **Rdzeń, moduł głęboki:** `src/lib/verdict/` — jedna funkcja na zewnątrz, cała reguła w środku.
- **Wejścia rdzenia:** `src/lib/forecast/openMeteo.ts`, `src/lib/services/sailing.ts`.
- **Ekrany:** `dashboard.astro` (werdykt) oraz `profile`, `boats`, `water-bodies` (formularze z zapisem).
- **Peryferia ze startera:** logowanie w `src/components/auth/` i `src/pages/auth/`.
- **Bez użycia:** `Welcome.astro`, `Topbar.astro`, `LibBadge.astro`.

## Realne powiązania

- **Ekran ↔ prognoza ↔ silnik ↔ dane** spotykają się tylko w `dashboard.astro` (importy; współzmiana w `8536e6a`).
- **Nazwy kolumn bazy → formularze → ekrany:** `max_wind_bft` i podobne przechodzą z migracji przez `forms.ts` i `sailing.ts` do szablonów (importy i grep). Zmiana kolumny dotyka wszystkich czterech miejsc.
- **Baza → izolacja danych:** `listBoats` i `listWaterBodies` nie filtrują po użytkowniku; całą ochronę daje RLS.
- Cykli brak. Dla SQL graf nie istnieje, więc powiązania polityk z kodem to `unknown` poza tym, co sprawdza e2e.

## Strefy ryzyka

| Strefa                | Dlaczego                                                              | Niezależne sygnały                                                                 | Gdzie                                                      |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **Droga do werdyktu** | błąd w zebraniu danych daje fałszywe „płyniemy" mimo poprawnej reguły | najwięcej zmian wśród ekranów (3); 9 importów; brak testu jednostkowego            | `src/pages/dashboard.astro`, `src/lib/services/sailing.ts` |
| **Reguła werdyktu**   | sens produktu i bezpieczeństwo                                        | poprawka reguły w `539221a`; od jej typów zależy 5 plików poza silnikiem i testami | `src/lib/verdict/verdict.ts`, `src/lib/verdict/types.ts`   |

**Do obserwacji:** zapis łodzi i akwenów (logika w stronach, ale mało zmian).

**Wygląda groźnie, ale nie jest:** częste zmiany `ci.yml` i `supabase/config.toml` to strojenie CI; częste zmiany `package.json` to skutek budowy projektu od zera.

## Kogo zapytać

O każdą strefę: Maciej Jarlaczyński. Uzasadnienia reguł są w PRD §Open Questions.

## Pierwszy dzień

1. `context/foundation/prd.md` — §Business Logic
2. `src/lib/verdict/types.ts` — słownik domeny w kodzie
3. `src/lib/verdict/verdict.ts` — cała reguła
4. `src/lib/verdict/verdict.test.ts` — granice progów
5. `src/pages/dashboard.astro` — jak dane trafiają do reguły
6. `src/lib/services/sailing.ts` — odczyt i mapowanie wierszy
7. `src/lib/forecast/openMeteo.ts` — prognoza i jej awarie
8. `supabase/migrations/20261231060000_sailors_boats_water_bodies.sql` — tabele i RLS

## Ograniczenia

- Jeden dzień historii nie pokazuje trendów, sezonowości ani obszarów, które wracają z błędami.
- Pliki `.astro` są poza grafem zależności.
- Mapa nie mówi nic o zachowaniu na produkcji ani o jakości prognozy.
- `unknown`: jak często Open-Meteo odmawia odpowiedzi zapytaniom z adresów Cloudflare Workers.
