# Raport architektoniczny: Planer wyjścia na wodę

Moduł 4, ścieżka 10xArchitect. Maciej Jarlaczyński, 2026-12-31. Sekcje 2, 3 i 5 opisują kod sprzed refaktoru (commit `7992769`).

## 1. Opisane projekty

Wszystkie artefakty powstały na jednym repozytorium: **MacJar/planer-wyjscia** (Astro 7 SSR, React 19, TypeScript, Supabase, Cloudflare Workers). Skala: ok. 2 tys. linii w `src/`, trzy tabele, jeden człowiek i agent, historia z jednego dnia.

L2: `context/map/repo-map.md`. L3: `context/changes/verdict-flow-analysis/research.md`. L4: `context/changes/refactor-opportunities/plan.md`. L5: `context/domain/` (destylacja, agregat, warstwa antykorupcyjna, słownik).

## 2. Mapa projektu (L2)

- **Strefa ryzyka nr 1 to droga do werdyktu,** nie sama reguła. `dashboard.astro` (9 importów) jako jedyny plik zna naraz bazę, prognozę i silnik, a test jednostkowy go nie obejmuje.
- **Silnik `src/lib/verdict/` jest czysty:** graf 47 modułów nie ma cykli, a silnik nie importuje niczego spoza siebie.
- **Lokalne centrum to `verdict/types.ts`;** zależy od niego 5 plików poza silnikiem i testami.
- **Niewiadome:** jeden dzień historii nie pokazuje trendów, pliki `.astro` są poza grafem zależności, a częstość odmów Open-Meteo dla Cloudflare Workers jest nieznana.

## 3. Analiza ficzera (L3)

**Przepływ:** prognoza → werdykt → ekran, czyli strefa ryzyka nr 1 z mapy.

**Feature overview.** Żeglarz otwiera `/dashboard` i wybiera łódź oraz akwen. Strona odczytuje jego progi z bazy i pobiera 12 godzin prognozy z Open-Meteo. Dla każdej godziny czysta funkcja wybiera najgorszą z ocen: wiatr, porywy, porywistość, wiatr od lądu. Wraca gotowy HTML z werdyktem i powodem; przepływ niczego nie zapisuje.

**Technical debt**

1. **Sklejenie w pliku strony.** `fetchForecast` i `verdictsForForecast` mają po jednym wywołaniu produkcyjnym, oba w `dashboard.astro` (potwierdzone ast-grepem). Najgroźniejszą ścieżkę sprawdza dziś tylko test w przeglądarce.
2. **Niepełna prognoza skraca pasek godzin.** PRD wymaga statusu „brak danych", a kod pomija godziny, które nie przyszły. Testu brak.
3. **Nieznana łódź w adresie daje werdykt dla innej łodzi.** Strona po cichu bierze pierwszą z listy.

ast-grep obalił też założenie, że do bazy sięga tylko serwis: 7 z 10 dostępów leży w ekranach.

## 4. Plan refaktoryzacji (L4)

**Wybrana opcja:** wydzielić ocenę wyjścia z `dashboard.astro` do czystej funkcji `assessOuting` i cienkiej `loadOuting`.

**Czego nie robimy:** nie zmieniamy progów ani kryteriów, bazy ani RLS, nie przenosimy zapisu łodzi i akwenów, nie dodajemy walidacji odpowiedzi Open-Meteo.

| Faza | Co robi                                       | Weryfikacja                                    |
| ---- | --------------------------------------------- | ---------------------------------------------- |
| 1    | test ekranu przy awarii prognozy              | auto: e2e                                      |
| 2    | nowy moduł, od testów                         | auto: testy jednostkowe, lint, typy            |
| 3    | przełączenie ekranu bez zmiany zachowania     | auto: te same e2e; ręcznie: ekran na telefonie |
| 4    | poprawka niepełnej prognozy i nieznanej łodzi | auto: testy jednostkowe; ręcznie: stary link   |

**Wykonane 2026-12-31** w PR #14-#17, po jednym na fazę. Ekran nie woła już prognozy ani silnika, a testy e2e z fazy 1 przeszły przełączenie bez zmian. Zostały ręczne sprawdzenia na telefonie i ze starym linkiem.

## 5. Domena wg DDD (L5)

**Ubiquitous language:** _werdykt_ (odpowiedź na jedną godzinę), _próg żeglarza_ (ile wiatru akceptuje człowiek), _limit łodzi_ (ile średniego wiatru znosi sprzęt), _sektor „od lądu"_ (kierunki spychające od brzegu), _ocena wyjścia_ (werdykty na 12 godzin).

**Najważniejsze rozjazdy model a kod**

- _Ocena wyjścia_ nie ma nazwy w kodzie; składa ją plik strony.
- Reguła wiatru od lądu dotyczy w PRD morza. Silnik nie czyta typu akwenu, więc morze bez podanego sektora nie jest chronione. To świadome ograniczenie, opisane w sekcji 6.

**Niezmiennik nr 1:** „płyniemy" powstaje tylko z kompletu: progi żeglarza, łódź, akwen i pełna godzina prognozy. Należy do agregatu `OutingAssessment` (ocena wyjścia). Przed refaktorem pilnowały go częściowo cztery pliki, teraz robi to jeden moduł.

**Anti-Corruption Layer:** przecieka dostęp do danych przez Supabase, przez dwie warstwy (serwis i ekrany). Zapytania lub typy klienta zna pięć plików, a szósty (`dashboard.astro`) tylko przekazuje klienta dalej. Projekt (niewykonany) zakłada port `SailorData` mówiący słowami domeny i jeden adapter znający tabele.

## 6. Decyzje, które należą do mnie

Kod i analizy pisało AI, a reguły i zakres rozstrzygałem ja.

- **Porywistość:** AI proponowało liczyć ją dopiero od porywów 4°B. Zostawiłem regułę z PRD, która działa przy każdym wietrze. Skutek: reguła jest prostsza i ostrożniejsza, ale przy słabym wietrze częściej każe refować.
- **Limit łodzi:** AI proponowało żółty werdykt, gdy porywy go przekroczą. Zdecydowałem, że limit dotyczy średniego wiatru, a porywy ocenia próg żeglarza. Każda liczba ma jedno znaczenie, ale łódź nie ma własnej ochrony przed porywami.
- **Morze bez sektora „od lądu":** AI zalecało wymagać sektora. Zostawiłem regułę bez zmian, więc za podanie sektora odpowiada żeglarz.
- **Refaktor:** AI ustawiło ocenę wyjścia na pierwszym miejscu, a ja zatwierdziłem tę kolejność i wykonanie całego planu.
