# Wydzielenie oceny wyjścia: plan refaktoryzacji

> Numery linii dotyczą commita `7992769`, na którym powstał plan. Wykonanie: PR #14-#17.

## Overview

Przenosimy drogę „dane żeglarza + prognoza → werdykt" z `src/pages/dashboard.astro` do modułu, który da się sprawdzić testem jednostkowym. Przy okazji zamykamy dwa ciche błędy znalezione w analizie.

## Current State Analysis

Strona odczytuje dane, wybiera łódź i akwen, pobiera prognozę, uruchamia silnik i rysuje wynik (`src/pages/dashboard.astro:12-45`). Silnik i klient prognozy mają testy jednostkowe, a sklejenie ich razem ma tylko e2e.

## Desired End State

`dashboard.astro` woła jedną funkcję i rysuje jej wynik. Każda z 12 godzin ma werdykt albo „brak danych", a nieznana łódź lub akwen w adresie daje komunikat zamiast werdyktu dla czegoś innego. `rg "fetchForecast|verdictsForForecast" src/pages` nic nie zwraca.

### Key Discoveries

- `fetchForecast` i `verdictsForForecast` mają po jednym wywołaniu produkcyjnym (`dashboard.astro:20`, `:27`), więc przełączenie jest jednym krokiem.
- `fetchForecast` przyjmuje `fetchImpl` (`src/lib/forecast/openMeteo.ts:53`), więc test nie potrzebuje sieci.
- `listBoats` i `listWaterBodies` polegają na RLS (`src/lib/services/sailing.ts:48-61`); nowy moduł musi dostać klienta z sesją żeglarza.

## What We're NOT Doing

- Nie zmieniamy progów, kryteriów ani powodów w `src/lib/verdict/verdict.ts`.
- Nie przenosimy zapisu łodzi, akwenów i profilu (kandydat 2 z researchu).
- Nie dodajemy walidacji odpowiedzi Open-Meteo (kandydat 3).
- Nie zmieniamy bazy ani RLS.
- Nie rozstrzygamy, co robić z akwenem morskim bez sektora; to pytanie domenowe Q-01.

## Implementation Approach

Najpierw test pilnujący obecnego zachowania, potem nowy moduł z testami, potem przełączenie strony, a dopiero na końcu zmiana zachowania. Każda faza to osobny PR, który można wycofać niezależnie od następnych.

## Phase 1: Zabezpieczenie zachowania

### Overview

Test e2e ekranu przy awarii prognozy, zanim ruszy kod.

### Changes Required:

#### 1. Stub prognozy i test

**File**: `e2e/forecast-stub.mjs`, `e2e/full-flow.spec.ts`

**Intent**: Stub odpowiada błędem dla umówionych współrzędnych, a test sprawdza, że ekran pokazuje „Brak danych".

**Contract**: Dla `latitude=0&longitude=0` stub zwraca HTTP 503.

### Success Criteria:

#### Automated Verification:

- Testy e2e przechodzą w CI

#### Manual Verification:

- Brak

## Phase 2: Moduł oceny wyjścia

### Overview

Czysta funkcja składająca wejścia w werdykt, pisana od testów.

### Changes Required:

#### 1. Ocena wyjścia

**File**: `src/lib/outing/outing.ts`, `src/lib/outing/outing.test.ts`

**Intent**: Jedno miejsce, które z progów, łodzi, akwenu i prognozy tworzy ocenę na 12 godzin.

**Contract**: `assessOuting({ sailor, boat, water, forecast }): OutingAssessment`; wynik zawiera `current` oraz `hours`, a pusta prognoza daje `current` z werdyktem `no-data`. Moduł importuje tylko `src/lib/verdict/`.

#### 2. Zebranie danych

**File**: `src/lib/services/outing.ts`

**Intent**: Odczyt profilu, łodzi, akwenów i prognozy oraz wywołanie `assessOuting`.

**Contract**: `loadOuting(db, userId, { boatId, waterId }, fetchForecast)`; prognoza jest parametrem, żeby test nie potrzebował sieci.

### Success Criteria:

#### Automated Verification:

- `npm test` przechodzi; nowe testy obejmują pełną prognozę, pustą i godzinę z `null`
- `npm run lint` i `npx astro check` przechodzą

#### Manual Verification:

- Brak

## Phase 3: Przełączenie ekranu

### Overview

Strona korzysta z nowego modułu. Zachowanie się nie zmienia.

### Changes Required:

#### 1. Ekran „Dziś na wodzie"

**File**: `src/pages/dashboard.astro`

**Intent**: Zastąpić linie 12-30 jednym wywołaniem; w pliku zostają etykiety, kolory i szablon.

**Contract**: `data-testid="verdict-card"` i `verdict-label` bez zmian; podpis Open-Meteo zostaje.

### Success Criteria:

#### Automated Verification:

- Wszystkie testy e2e przechodzą bez zmian w ich treści
- `rg "fetchForecast|verdictsForForecast" src/pages` nic nie zwraca

#### Manual Verification:

- Ekran na telefonie wygląda tak samo jak przed zmianą

## Phase 4: Poprawki zachowania

### Overview

Dwa ciche błędy, które po wydzieleniu modułu da się naprawić i sprawdzić jednostkowo.

### Changes Required:

#### 1. Niepełna prognoza i nieznany wybór

**File**: `src/lib/outing/outing.ts`, `src/lib/services/outing.ts`, `src/pages/dashboard.astro`

**Intent**: Godziny, których prognoza nie objęła, dostają „brak danych". Nieznany identyfikator w adresie daje komunikat i wybór z listy.

**Contract**: `hours` ma zawsze 12 pozycji, gdy prognoza zwróciła choć jedną godzinę; `loadOuting` zwraca osobny stan dla nieznanego wyboru.

### Success Criteria:

#### Automated Verification:

- Test: prognoza na 5 godzin daje 7 godzin „brak danych"
- Test: nieznany `boatId` nie daje werdyktu

#### Manual Verification:

- Stary link do usuniętej łodzi pokazuje zrozumiały komunikat

## Testing Strategy

### Unit Tests:

- Pełna, pusta i niepełna prognoza; godzina z `null`; nieznana łódź i akwen; brak łodzi

### Integration Tests:

- Istniejące `e2e/verdict.spec.ts` i `e2e/full-flow.spec.ts` bez zmian treści w fazie 3

### Manual Testing Steps:

1. Otwórz ekran na telefonie i porównaj z wersją sprzed zmiany.
2. Usuń łódź, wejdź na stary link i sprawdź komunikat.

## Performance Considerations

Liczba zapytań się nie zmienia: trzy odczyty równolegle i jedna prognoza.

## Migration Notes

Brak zmian w bazie. Każdą fazę cofa revert jej PR-a.

## References

- Research: `context/changes/refactor-opportunities/research.md`
- Analiza przepływu: `context/changes/verdict-flow-analysis/research.md`
- Projekt agregatu: `context/domain/02-invariant-aggregate-refactor.md`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Zabezpieczenie zachowania

#### Automated

- [x] 1.1 Testy e2e przechodzą w CI — 75583d6

### Phase 2: Moduł oceny wyjścia

#### Automated

- [x] 2.1 Testy jednostkowe oceny wyjścia przechodzą — 242dd1f
- [x] 2.2 Lint i astro check przechodzą — 242dd1f

### Phase 3: Przełączenie ekranu

#### Automated

- [x] 3.1 Testy e2e przechodzą bez zmian w treści — ed3f9ec
- [x] 3.2 Strony nie wołają prognozy ani silnika — ed3f9ec

#### Manual

- [ ] 3.3 Ekran na telefonie wygląda tak samo

### Phase 4: Poprawki zachowania

#### Automated

- [x] 4.1 Prognoza na 5 godzin daje 7 godzin „brak danych" — a0da4fe
- [x] 4.2 Nieznana łódź nie daje werdyktu — a0da4fe

#### Manual

- [ ] 4.3 Stary link do usuniętej łodzi pokazuje komunikat
