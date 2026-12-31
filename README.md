# Planer wyjścia na wodę

Aplikacja webowa, która na podstawie prognozy wiatru dla wybranego akwenu daje żeglarzowi werdykt na najbliższe 12 godzin: **płyniemy**, **płyniemy z refem** albo **zostajemy**, dopasowany do jego doświadczenia i łodzi.

Dokumentacja projektu: [`context/foundation/`](context/foundation/) (shape-notes, PRD i kolejne dokumenty).

Dane pogodowe: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## Uruchomienie

Potrzebne: Node 26 (`.nvmrc`) i Docker do lokalnej bazy.

```bash
npm ci
npx supabase start            # lokalna baza z migracjami; wypisze adres i klucz
cp .env.example .dev.vars     # wpisz SUPABASE_URL i SUPABASE_KEY
npm run dev
```

## Testy

```bash
npm run lint
npx astro check
npm test                      # jednostkowe
npm run e2e                   # wymaga działającej aplikacji i stubu prognozy, patrz .github/workflows/ci.yml
npm test --prefix ai-reviewer # agent code review
```

Aplikacja: https://planer-wyjscia.maciej-jarlaczynski.workers.dev
