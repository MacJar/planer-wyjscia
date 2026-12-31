---
title: "Niezmiennik nr 1: „płyniemy” tylko z kompletu danych"
created: 2026-12-31
type: refactor-plan
commit: 7992769
---

# Agregat oceny wyjścia

To plan, nie implementacja. Fazy wykonania są w `context/changes/refactor-opportunities/plan.md`.

## Niezmienniki i wybór

| Niezmiennik (ID z destylacji)          | Rdzeniowy                                    | Rozproszenie                                                           | Egzekwowanie |
| -------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- | ------------ |
| R-01 „płyniemy" tylko z kompletu wejść | najwyżej: PRD, kryterium sukcesu i guardrail | 4 pliki: `verdict.ts`, `openMeteo.ts`, `sailing.ts`, `dashboard.astro` | częściowe    |
| R-02 zawsze 12 ocenionych godzin       | wysoko                                       | 2 pliki                                                                | brak         |
| R-03 bez refu nie ma „z refem"         | wysoko                                       | 1 plik                                                                 | pełne        |
| R-05 izolacja danych                   | wysoko                                       | baza                                                                   | pełne, w RLS |

**Wybór: R-01 razem z R-02.** Jest najbliżej bezpieczeństwa żeglarza i ma najwięcej strażników, z których żaden nie widzi całości.

## Diagnoza

- **Godzina prognozy:** silnik zwraca „brak danych" przy `null` (`src/lib/verdict/verdict.ts:28-36`). Działa.
- **Progi żeglarza:** błąd odczytu rzuca wyjątek (`src/lib/services/sailing.ts:32-42`). Do PR #4 błąd był połykany, a w jego miejsce wchodziły progi początkującego.
- **Awaria prognozy:** klient zwraca pustą listę (`src/lib/forecast/openMeteo.ts:60-68`), a o znaczeniu tej pustki decyduje dopiero szablon (`src/pages/dashboard.astro:84-91`).
- **Niepełna prognoza:** nikt nie sprawdza liczby godzin (`openMeteo.ts:34`).
- **Wybór łodzi i akwenu:** strona po cichu bierze pierwszą pozycję (`dashboard.astro:14-15`).

## Projekt

Korzeń agregatu: `OutingAssessment`. Powstaje w jednym miejscu i po utworzeniu się nie zmienia.

```ts
interface OutingInput {
  sailor: SailorThresholds;
  boat: Boat;
  water: WaterBody;
  forecast: ForecastHour[]; // może być pusta albo krótsza niż 12
}

interface OutingAssessment {
  current: HourVerdict; // zawsze istnieje; bez prognozy ma werdykt no-data
  hours: HourVerdict[]; // 12 pozycji, gdy prognoza ma choć jedną godzinę
}

class UnknownBoatError extends Error {}
class UnknownWaterBodyError extends Error {}

function assessOuting(input: OutingInput): OutingAssessment;
//  forecast pusta      -> current = no-data, hours = []
//  forecast ma n < 12  -> brakujące godziny dopisane jako no-data
//  poza tym            -> verdictForHour dla każdej godziny
```

Zebranie danych: `loadOuting(db, userId, selection, fetchForecast)`. Nieznany identyfikator łodzi albo akwenu rzuca nazwany błąd, a strona zamienia go na komunikat. Transakcja nie jest potrzebna, bo przepływ niczego nie zapisuje.

## Przed i po

| Miejsce                 | Dziś                            | Po zmianie                   |
| ----------------------- | ------------------------------- | ---------------------------- |
| `dashboard.astro:12-30` | zbiera, pobiera, ocenia, skleja | jedno wywołanie `loadOuting` |
| `dashboard.astro:84-91` | interpretuje pustą listę        | rysuje `current`             |
| `openMeteo.ts:34`       | decyduje o liczbie godzin       | tylko mapuje odpowiedź       |
| `verdict.ts`            | ocenia godzinę                  | bez zmian                    |

## Testy (od nich zaczyna się faza 2)

- **Legalne:** 12 pełnych godzin; łódź bez refu; akwen z sektorem przez północ.
- **Graniczne:** pusta prognoza; 5 godzin z 12; godzina z `null` w środku.
- **Nielegalne:** nieznana łódź; nieznany akwen; błąd odczytu profilu.

## Nazwy do słownika

`OutingAssessment`, `assessOuting`, `loadOuting`, `UnknownBoatError`, `UnknownWaterBodyError`.
