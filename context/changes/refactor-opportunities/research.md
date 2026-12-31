---
change_id: refactor-opportunities
created: 2026-12-31
last_updated: 2026-12-31
commit: 7992769
verification_commit: 7992769
tags: [research, refactor, verified]
---

# Co warto zrefaktoryzować

Źródła: `context/changes/verdict-flow-analysis/research.md` i `context/map/repo-map.md`. Trzy spojrzenia (kształt, historia, wykonalność) wykonano kolejno, bez subagentów.

## Lista i klasyfikacja problemów

| #   | Problem                                                         | Klasyfikacja                         |
| --- | --------------------------------------------------------------- | ------------------------------------ |
| K1  | Zebranie danych, prognoza i reguła sklejone w `dashboard.astro` | KANDYDAT                             |
| K2  | Zapis do bazy i obsługa formularzy w plikach trzech ekranów     | KANDYDAT                             |
| K3  | Nieużywany kod startera                                         | KANDYDAT                             |
| K4  | Kształt odpowiedzi Open-Meteo nie jest sprawdzany               | KANDYDAT                             |
| P1  | Krótsza prognoza skraca pasek                                   | zachowanie; wejście do K1            |
| P2  | Nieznana łódź w adresie daje werdykt dla innej                  | zachowanie; wejście do K1            |
| P3  | Akwen morski bez sektora wyłącza regułę                         | decyzja domenowa, nie struktura kodu |
| P4  | Brak testu ekranu przy awarii prognozy                          | luka w testach; wejście do K1        |

## K1: ocena wyjścia w pliku strony

- **Obecny kształt (evidence):** `src/pages/dashboard.astro:12-30` odczytuje dane, wybiera łódź i akwen, pobiera prognozę, uruchamia silnik i skleja wynik z godzinami. Dalej, w liniach 31-45, dobiera etykiety, kolory i format.
- **Historia:** strona pochodzi ze startera, a przepływ dopisano w `b6f634c` razem ze wszystkimi ekranami. Żaden dokument nie uzasadnia tego miejsca. **Werdykt:** przypadkowa złożoność (inference; opis commita milczy).
- **Wykonalność:** istniejące abstrakcje wystarczą. `fetchForecast` przyjmuje `fetchImpl`, silnik jest czysty, a dwa testy e2e pilnują zachowania ekranu.

## K2: zapis w plikach ekranów

- **Obecny kształt (evidence):** 7 z 10 wywołań `db.from` leży w `boats.astro` (14, 22, 23), `water-bodies.astro` (15, 26, 27) i `profile.astro` (14). Obsługa `create` / `update` / `delete` w `boats.astro` i `water-bodies.astro` jest prawie taka sama.
- **Ukryty błąd (evidence):** aktualizacja nieistniejącego wiersza nie zwraca błędu, więc ekran pokaże „Zapisano".
- **Historia:** powstało w `b6f634c`. **Werdykt:** przypadkowa złożoność (inference).
- **Wykonalność:** funkcje zapisu mogą trafić do `sailing.ts` ekran po ekranie.

## K3: kod startera

- **Obecny kształt (evidence):** `Welcome.astro` i `LibBadge.astro` nie mają importujących, `Topbar.astro` jest używany tylko przez `Welcome`.
- **Historia:** `9f87eba`, scaffold startera. **Werdykt:** pozostałość.
- **Wykonalność:** usunięcie trzech plików.

## K4: kontrakt Open-Meteo

- **Obecny kształt (evidence):** rzutowanie `as OpenMeteoResponse` w `openMeteo.ts:64`; jednostka jest zamawiana w linii 23, ale nie sprawdzana w odpowiedzi.
- **Historia:** `809129a`. **Werdykt:** unknown.
- **Wykonalność:** `zod` jest już w projekcie; zmiana mieści się w jednym pliku.

## Refactor opportunities (ranked)

### 1. K1: wydzielić ocenę wyjścia

- **Dziś → docelowo:** logika w `dashboard.astro` → czysta funkcja `assessOuting` oraz cienka funkcja zbierająca dane; strona tylko rysuje.
- **Dlaczego pierwsze:** to strefa ryzyka nr 1, a trzy znalezione problemy (P1, P2, P4) można tu naprawić i sprawdzić bez przeglądarki. Koszt zmiany jest mały, bo wywołanie jest jedno.
- **Zasięg:** `dashboard.astro`, nowy moduł w `src/lib/`, testy. Baza i silnik bez zmian.
- **Ścieżka:** testy opisujące obecne zachowanie → nowa funkcja → przełączenie strony → poprawki P1 i P2.
- **Pierwszy krok:** test e2e ekranu przy awarii prognozy.

### 2. K2: przenieść zapis do serwisu

- **Dziś → docelowo:** `db.from` w ekranach → funkcje `saveBoat`, `deleteBoat` i podobne w warstwie danych.
- **Dlaczego drugie:** usuwa powtórzenie i fałszywe „Zapisano", ale nie dotyka werdyktu.
- **Zasięg:** trzy ekrany i `sailing.ts`.
- **Pierwszy krok:** test e2e zapisu usuniętej łodzi.

### 3. K4: sprawdzać kontrakt prognozy

- **Dziś → docelowo:** rzutowanie → walidacja odpowiedzi i jednostki, a błąd daje „brak danych".
- **Dlaczego trzecie:** małe prawdopodobieństwo, ale skutkiem byłby zły werdykt.
- **Zasięg:** `openMeteo.ts` i testy.

### Rozważone i odrzucone

- **K3** — warto zrobić przy okazji, ale to porządki, nie refaktor struktury.
- **Podział `verdict.ts` na osobne reguły** — 78 linii i jeden powód do zmiany; podział dodałby warstwę bez zysku.
- **P3** — wymaga decyzji właściciela o regule, więc trafia do notatek domenowych.

## Weryfikacja twierdzeń (ast-grep)

Część skryptową plików `.astro` wyodrębniono do TypeScript z zachowaniem numerów linii.

| Twierdzenie                              | Werdykt      | Dowód                                                    | Metoda                                           |
| ---------------------------------------- | ------------ | -------------------------------------------------------- | ------------------------------------------------ |
| Ocena wyjścia ma jedno miejsce wywołania | potwierdzone | `dashboard.astro:20`, `:27`                              | `fetchForecast($$$)`, `verdictsForForecast($$$)` |
| 7 z 10 dostępów do bazy jest w ekranach  | potwierdzone | linie wymienione w K2 oraz `sailing.ts:37`, `:49`, `:55` | `$DB.from($T)`                                   |
| Pliki startera nie mają użyć             | potwierdzone | `Topbar` tylko w `Welcome.astro:2`                       | grep, bo to importy w `.astro`                   |
