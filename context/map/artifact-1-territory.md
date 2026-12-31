# Artefakt 1: terytorium (historia gita)

Repo: MacJar/planer-wyjscia @ 7992769. Historia ma jeden dzień (2026-12-31), więc okno 12 miesięcy oznacza całą historię: 11 commitów bez merge'ów. Pominięto `package-lock.json`, skille w `.claude/` i pliki graficzne.

**Udział agenta:** wszystkie 11 commitów napisał agent (Claude). `809129a` (silnik werdyktu i klient prognozy) ma w metadanych autora Macieja Jarlaczyńskiego, bo PR #1 scalono metodą squash; oryginalny commit `a42a184` jest autorstwa agenta. Podziału na miesiące ani kwartały nie da się zrobić.

## Najczęściej zmieniane pliki

| Plik                            | Commity | Za co odpowiada                    |
| ------------------------------- | ------- | ---------------------------------- |
| `src/pages/dashboard.astro`     | 3       | ekran „Dziś na wodzie" z werdyktem |
| `src/lib/forecast/openMeteo.ts` | 3       | pobranie prognozy                  |
| `context/foundation/prd.md`     | 3       | wymagania i reguła biznesowa       |
| `.github/workflows/ci.yml`      | 3       | bramki jakości i wdrożenie         |
| `src/lib/verdict/verdict.ts`    | 2       | reguła werdyktu                    |
| `src/lib/services/sailing.ts`   | 2       | odczyt profilu, łodzi i akwenów    |
| `src/pages/water-bodies.astro`  | 2       | akweny                             |

## Poprawki

- `539221a` poprawia zachowanie produktu: cichy powrót do progów domyślnych, porywy przy ciszy, link potwierdzający.
- `a164438` i `d8d6cab` poprawiają CI metodą prób i błędów; to nie jest sygnał o jakości produktu.
- Revertów: 0. Liczba PR-ów zamkniętych bez scalenia: 0.

## Współzmiany

Przy 11 commitach to obserwacje, nie statystyka.

- `dashboard.astro` i `openMeteo.ts` zmieniły się razem w `8536e6a`: adres prognozy dla testów e2e przeszedł przez stronę do klienta (1 z 3 commitów każdego pliku).
- `verdict.ts`, `openMeteo.ts` i `sailing.ts` zmieniły się razem w `539221a`, bo wszystkie trzy dostarczają wejścia do jednego werdyktu.
- Wspólnym mianownikiem zmian jest `package.json`, edytowany ręcznie.
