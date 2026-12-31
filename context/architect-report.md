# Raport architektoniczny: Planer wyjścia na wodę

Moduł 4, ścieżka 10xArchitect. Maciej Jarlaczyński, 2026-12-31. Stan kodu: commit `7992769`.

## 1. Opisane projekty

Wszystkie artefakty powstały na jednym repozytorium: **MacJar/planer-wyjscia** (Astro 7 SSR, React 19, TypeScript, Supabase, Cloudflare Workers). Skala: ok. 2 tys. linii w `src/`, trzy tabele, jeden człowiek i agent, historia z jednego dnia.

| Artefakt     | Plik                                                 |
| ------------ | ---------------------------------------------------- |
| L2, mapa     | `context/map/repo-map.md`                            |
| L3, research | `context/changes/verdict-flow-analysis/research.md`  |
| L4, plan     | `context/changes/refactor-opportunities/plan.md`     |
| L5, domena   | `context/domain/01-…`, `02-…`, `03-…`, `glossary.md` |

## 2. Mapa projektu (L2)

- **Strefa ryzyka nr 1 to droga do werdyktu,** nie sama reguła. `dashboard.astro` ma 9 importów i jako jedyny plik zna naraz bazę, prognozę i silnik. Test jednostkowy go nie obejmuje.
- **Silnik `src/lib/verdict/` jest czysty:** graf 47 modułów nie ma cykli, a silnik nie importuje niczego spoza siebie.
- **Lokalne centrum to `verdict/types.ts`;** zależy od niego 5 plików poza silnikiem i testami.
- **Punkty wejścia:** ekran `/dashboard`, trzy ekrany z formularzami i endpointy logowania.
- **Niewiadome:** jeden dzień historii nie pokazuje trendów, pliki `.astro` są poza grafem zależności, a częstość odmów Open-Meteo dla Cloudflare Workers jest nieznana.

## 3. Analiza ficzera (L3)

**Przepływ:** prognoza → werdykt → ekran, czyli strefa ryzyka nr 1 z mapy.

**Feature overview.** Żeglarz otwiera `/dashboard` i wybiera łódź oraz akwen. Strona odczytuje jego progi z bazy i pobiera 12 godzin prognozy z Open-Meteo. Dla każdej godziny czysta funkcja wybiera najgorszą z ocen: wiatr, porywy, porywistość, wiatr od lądu. Wraca gotowy HTML z werdyktem i powodem; przepływ niczego nie zapisuje.

**Technical debt**

1. **Sklejenie w pliku strony.** `fetchForecast` i `verdictsForForecast` mają po jednym wywołaniu produkcyjnym, oba w `dashboard.astro` (potwierdzone ast-grepem). Najgroźniejszą ścieżkę sprawdza dziś tylko test w przeglądarce.
2. **Niepełna prognoza skraca pasek godzin.** PRD wymaga statusu „brak danych", a kod pomija godziny, które nie przyszły. Testu brak.
3. **Nieznana łódź w adresie daje werdykt dla innej łodzi.** Strona po cichu bierze pierwszą z listy.

ast-grep obalił też dwa założenia. Skalę Beauforta liczy nie tylko silnik, ale i ekran, a 7 z 10 dostępów do bazy leży w ekranach, nie w serwisie.

## 4. Plan refaktoryzacji (L4)

**Wybrana opcja:** wydzielić ocenę wyjścia z `dashboard.astro` do czystej funkcji `assessOuting` i cienkiej `loadOuting`. Strona tylko rysuje wynik.

**Czego nie robimy:** nie zmieniamy progów ani kryteriów, bazy ani RLS, nie przenosimy zapisu łodzi i akwenów, nie dodajemy walidacji odpowiedzi Open-Meteo.

| Faza | Co robi                                       | Weryfikacja                                    |
| ---- | --------------------------------------------- | ---------------------------------------------- |
| 1    | test ekranu przy awarii prognozy              | auto: e2e                                      |
| 2    | nowy moduł, od testów                         | auto: testy jednostkowe, lint, typy            |
| 3    | przełączenie ekranu bez zmiany zachowania     | auto: te same e2e; ręcznie: ekran na telefonie |
| 4    | poprawka niepełnej prognozy i nieznanej łodzi | auto: testy jednostkowe; ręcznie: stary link   |

Plan jest gotowy, implementacja nie ruszyła.

## 5. Domena wg DDD (L5)

**Ubiquitous language:** _werdykt_ (odpowiedź na jedną godzinę), _próg żeglarza_ (ile wiatru akceptuje człowiek), _limit łodzi_ (ile średniego wiatru znosi sprzęt), _sektor „od lądu"_ (kierunki spychające od brzegu), _ocena wyjścia_ (werdykty na 12 godzin).

**Najważniejsze rozjazdy model a kod**

- _Ocena wyjścia_ nie ma nazwy w kodzie; składa ją plik strony.
- Próg żeglarza i limit łodzi to dwa pojęcia, a w bazie ta sama nazwa kolumny `max_wind_bft`.
- Reguła wiatru od lądu dotyczy w PRD morza. Silnik nie czyta typu akwenu, więc morze bez podanego sektora nie jest chronione. To pytanie do mnie, nie błąd do cichej naprawy.

**Niezmiennik nr 1:** „płyniemy" powstaje tylko z kompletu: progi żeglarza, łódź, akwen i pełna godzina prognozy. Należy do agregatu `OutingAssessment` (ocena wyjścia). Dziś pilnują go częściowo cztery pliki.

**Anti-Corruption Layer:** przecieka dostęp do danych przez Supabase, przez dwie warstwy (serwis i ekrany) i pięć plików. Projekt zakłada port `SailorData` mówiący słowami domeny i jeden adapter znający tabele.

## 6. Decyzje, które należą do mnie

AI zaproponowało, żeby porywistość liczyła się dopiero od porywów 4°B; zostawiłem regułę z PRD, która działa przy każdym wietrze. AI zaproponowało też żółty werdykt, gdy porywy przekraczają limit łodzi; zdecydowałem, że limit łodzi dotyczy tylko średniego wiatru. Ustaliłem również, że łódź bez refu zamienia żółty w czerwony oraz że domyślny próg wiatru od lądu dla morza to 4°B. Wybór pierwszego refaktoru zaproponowało AI na podstawie rankingu. **[DO UZUPEŁNIENIA PRZEZ AUTORA: dlaczego tak zdecydowałem i czy zatwierdzam kolejność refaktoru]**
