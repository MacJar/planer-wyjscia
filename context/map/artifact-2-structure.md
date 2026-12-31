# Artefakt 2: struktura (dependency-cruiser)

Repo @ 7992769. Narzędzie: dependency-cruiser 18.9.1 na `src` i `e2e`: 47 modułów, 70 zależności, 0 cykli, 0 naruszeń reguł. Konfiguracja była poza repo; reguły: zakaz cykli oraz zakaz importu czegokolwiek spoza `src/lib/verdict` do silnika.

**Ograniczenie:** dependency-cruiser nie czyta plików `.astro`. Wszystkie ekrany są więc poza grafem, a ich powiązania pochodzą z importów odczytanych grepem.

## Obserwacje

1. **Silnik werdyktu jest czysty.** `src/lib/verdict/` importuje tylko własne pliki.
2. **`src/lib/verdict/types.ts` to lokalne centrum.** Korzystają z niego klient prognozy, serwis danych, silnik i trzy ekrany (`dashboard`, `profile`, `water-bodies`).
3. **`dashboard.astro` skupia przepływ.** Ma 9 importów modułów: układ strony, sesja, dane, prognoza, zmienne środowiska, silnik, skala Beauforta, typy i `cn`. Żaden inny plik nie zna naraz bazy, prognozy i reguły.
4. **`src/lib/supabase.ts` ma 6 importujących:** `middleware.ts`, `session.ts`, trzy endpointy logowania i `auth/callback.ts`.
5. **Kod startera bez użycia:** `Welcome.astro`, `Topbar.astro` (importuje go tylko `Welcome`) i `LibBadge.astro`.

## Testowalność

| Miejsce                                        | Ocena                                | Warstwa testu       |
| ---------------------------------------------- | ------------------------------------ | ------------------- |
| `src/lib/verdict/`                             | łatwe, czyste funkcje                | jednostkowy         |
| `src/lib/forecast/openMeteo.ts`                | łatwe, `fetch` jest parametrem       | jednostkowy         |
| `src/lib/services/sailing.ts`                  | wymaga atrapy klienta Supabase       | jednostkowy lub e2e |
| `src/pages/dashboard.astro`                    | trudne, logika w pliku strony        | dziś wyłącznie e2e  |
| `src/pages/{boats,water-bodies,profile}.astro` | trudne, zapis do bazy w pliku strony | dziś wyłącznie e2e  |
