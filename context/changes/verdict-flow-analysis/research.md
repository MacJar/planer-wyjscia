---
change_id: verdict-flow-analysis
created: 2026-12-31
last_updated: 2026-12-31
commit: 7992769
tags: [research, verified]
---

# Przepływ prognoza → werdykt → ekran

**Pytanie:** jak prognoza staje się werdyktem na ekranie i co może po drodze dać fałszywe „płyniemy"?

**Dlaczego ten przepływ:** to strefa ryzyka nr 1 w `context/map/repo-map.md`. Trzy spojrzenia z lekcji (ślad, luki w testach, zasięg zmiany) wykonano kolejno w jednej sesji, bez subagentów.

## Feature overview

Żeglarz otwiera `/dashboard`, opcjonalnie z parametrami `boat` i `water`. Strona odczytuje jego progi, łodzie i akweny, pobiera 12 godzin prognozy dla współrzędnych akwenu i dla każdej godziny uruchamia czystą funkcję werdyktu. Wraca gotowy HTML: karta najbliższej godziny z powodem i pasek godzin. Przepływ niczego nie zapisuje, więc stan zmienia się tylko na innych ekranach.

```mermaid
sequenceDiagram
  participant P as Przeglądarka
  participant M as middleware.ts
  participant D as dashboard.astro
  participant S as sailing.ts
  participant O as openMeteo.ts
  participant V as verdict.ts
  P->>M: GET /dashboard?boat&water
  M->>D: użytkownik z sesji albo przekierowanie
  D->>S: getProfile, listBoats, listWaterBodies
  S-->>D: wiersze z bazy albo wyjątek
  D->>O: fetchForecast(lat, lon, 12)
  O-->>D: godziny albo [] przy awarii
  D->>V: verdictsForForecast(godziny, progi, łódź, akwen)
  V-->>D: werdykt i powód na godzinę
  D-->>P: karta i pasek godzin
```

### Ślad (evidence)

1. `src/middleware.ts:4` i `:18` — ekran chroniony; bez sesji przekierowanie na logowanie.
2. `src/pages/dashboard.astro:12-13` — sesja i równoległy odczyt profilu, łodzi i akwenów.
3. `src/pages/dashboard.astro:14-15` — wybór z adresu, a gdy się nie zgadza, pierwsza pozycja z listy.
4. `src/lib/services/sailing.ts:36-46` — profil; brak wiersza daje progi początkującego, błąd odczytu daje wyjątek.
5. `src/pages/dashboard.astro:20-26` — zapytanie o prognozę z adresem z konfiguracji.
6. `src/lib/forecast/openMeteo.ts:31-40` — mapowanie odpowiedzi; brakująca wartość to `null`.
7. `src/lib/forecast/openMeteo.ts:56-68` — limit 2,5 s; każda awaria daje pustą listę i wpis w logu.
8. `src/lib/verdict/verdict.ts:28-36` — niekompletna godzina to `no-data`.
9. `src/lib/verdict/verdict.ts:41-68` — cztery kryteria, wygrywa najgorsze.
10. `src/pages/dashboard.astro:84-91` — pusta lista daje kartę „Brak danych".

## Pokrycie testami

| Gałąź                                                | Test                                         |
| ---------------------------------------------------- | -------------------------------------------- |
| Reguła, granice, brak danych, sektor przez północ    | jednostkowe (`verdict.test.ts`)              |
| Awaria prognozy, błąd HTTP, limit czasu              | jednostkowe (`openMeteo.test.ts`)            |
| Brak profilu i błąd odczytu profilu                  | jednostkowe (`sailing.test.ts`)              |
| Ekran: z refem, zostajemy, wiatr od lądu, brak łodzi | e2e (`full-flow.spec.ts`, `verdict.spec.ts`) |
| Izolacja łodzi dwóch żeglarzy                        | e2e (`full-flow.spec.ts`)                    |
| **Ekran przy awarii prognozy**                       | **brak**                                     |
| **Prognoza krótsza niż 12 godzin**                   | **brak**                                     |
| **Nieznana łódź lub akwen w adresie**                | **brak**                                     |
| **`toBoat` i `toWaterBody`**                         | **brak jednostkowych; pośrednio e2e**        |

## Zasięg zmiany

- **Nowe kryterium werdyktu:** `verdict.ts` i testy; gdy wymaga nowej danej, także migracja, `forms.ts`, `sailing.ts`, formularz i mapowanie.
- **Inne źródło prognozy:** `openMeteo.ts`, importy w `dashboard.astro:5`, zmienna `OPEN_METEO_BASE_URL` w `astro.config.mjs`, stub e2e i CI.
- **Nowy stan werdyktu:** `types.ts`, `verdict.ts` i trzy słowniki w `dashboard.astro:31-43`; kompletność słowników pilnuje kompilator.
- **Historia:** `dashboard.astro` i `openMeteo.ts` zmieniły się razem w `8536e6a`.

## Technical debt

1. **Zebranie danych, prognoza i reguła są sklejone w pliku strony.** (evidence) `fetchForecast`, `verdictsForForecast` i trzy mapowania wierszy mają po jednym wywołaniu produkcyjnym, wszystkie w `dashboard.astro:20-27`. (inference) Najgroźniejszej ścieżki produktu nie da się sprawdzić szybkim testem; wymaga przeglądarki i bazy.
2. **Krótsza prognoza skraca pasek bez słowa.** (evidence) `openMeteo.ts:34` mapuje tyle godzin, ile przyszło, a `dashboard.astro:30` tyle rysuje. PRD US-04 mówi, że brakująca godzina ma status „brak danych".
3. **Nieznana łódź w adresie daje werdykt dla innej łodzi.** (evidence) `dashboard.astro:14`. Stary link po usunięciu łodzi pokaże pierwszą z listy. Nazwa jest widoczna w polu wyboru, ale komunikatu nie ma.
4. **Akwen morski bez sektora wyłącza regułę wiatru od lądu.** (evidence) `verdict.ts:47`; pole `kind` jest przepisywane w `sailing.ts:69`, a silnik go nie czyta. Żeglarz nie dostaje ostrzeżenia.
5. **Kształt odpowiedzi Open-Meteo jest zakładany, nie sprawdzany.** (evidence) rzutowanie w `openMeteo.ts:64`. (inference) Zmiana jednostki po stronie API przeszłaby niezauważona.

## Unknown

- Jak często Open-Meteo odrzuca zapytania z Cloudflare Workers; od `539221a` przyczyna trafia do logów.
- Czy werdykt mieści się w 3 sekundach na telefonie; nikt tego nie zmierzył.

## Weryfikacja twierdzeń (ast-grep)

ast-grep nie obsługuje `.astro`, więc część między znacznikami `---` wyodrębniono do plików TypeScript z zachowaniem numerów linii. Każde zero potwierdzono grepem.

| Twierdzenie                                          | Werdykt      | Dowód                                             | Wzorzec                                             |
| ---------------------------------------------------- | ------------ | ------------------------------------------------- | --------------------------------------------------- |
| `fetchForecast` ma jedno wywołanie produkcyjne       | potwierdzone | `dashboard.astro:20`                              | `fetchForecast($$$)`                                |
| `verdictsForForecast` ma jedno wywołanie             | potwierdzone | `dashboard.astro:27`                              | `verdictsForForecast($$$)`                          |
| Mapowania wierszy są wołane tylko z dashboardu       | potwierdzone | `dashboard.astro:27`                              | `toThresholds($A)`, `toBoat($A)`, `toWaterBody($A)` |
| Silnik nie czyta `kind`                              | potwierdzone | jedyne trafienie `sailing.ts:69`                  | `$X.kind`                                           |
| Przeliczanie na skalę Beauforta jest tylko w silniku | **obalone**  | także `dashboard.astro:45`                        | `knotsToBeaufort($A)`                               |
| Baza jest czytana i zapisywana tylko przez serwis    | **obalone**  | 10 wywołań: 3 w `sailing.ts`, 7 w trzech ekranach | `$DB.from($T)`                                      |
