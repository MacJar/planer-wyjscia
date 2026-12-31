---
title: "Anti-Corruption Layer: dane żeglarza za wąskim portem"
created: 2026-12-31
type: refactor-plan
commit: 7992769
---

# Przeciek Supabase do ekranów

To plan, nie implementacja.

## Zależności zewnętrzne

| Zależność                      | Kto ją zna                                                                                               | Ocena                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Supabase, dostęp do danych** | `sailing.ts`, `session.ts`, `boats.astro`, `water-bodies.astro`, `profile.astro`                         | przecieka do ekranów: budują zapytania i znają nazwy kolumn          |
| Supabase Auth                  | `middleware.ts`, trzy endpointy w `src/pages/api/auth/`, `auth/callback.ts`, `authErrors.ts`, `env.d.ts` | naturalne miejsca logowania; zmiana dostawcy i tak dotknie logowania |
| Open-Meteo                     | `openMeteo.ts`; `dashboard.astro:5` zna adres i podpis                                                   | prawie szczelne; surowy kształt odpowiedzi nie wychodzi z modułu     |

**Wybór: dostęp do danych przez Supabase.** Przechodzi przez dwie warstwy (serwis i ekrany) i pięć plików. Dokumenty nie obiecują wymienności bazy, więc powodem nie jest przyszła migracja, tylko dzisiejszy koszt: nazwa kolumny żyje w migracji, `forms.ts`, `sailing.ts` i szablonach.

## Diagnoza

- 7 z 10 wywołań `db.from` leży w ekranach: `boats.astro:14,22,23`, `water-bodies.astro:15,26,27`, `profile.astro:14`.
- Obsługa zapisu i usuwania w `boats.astro` i `water-bodies.astro` jest powtórzona.
- `session.ts` oddaje ekranom pełnego klienta bazy, więc każdy ekran może zapytać o cokolwiek; chroni tylko RLS.
- Edycja usuniętego wiersza nie zwraca błędu i ekran pokazuje „Zapisano" (rozjazd D-04).

## Projekt

Port zna tylko słowa domeny. Adapter jako jedyny zna tabele, kolumny i bibliotekę.

```ts
interface SailorData {
  thresholds(): Promise<SailorProfile>;
  saveThresholds(profile: SailorProfile): Promise<void>;
  boats(): Promise<SavedBoat[]>;
  addBoat(boat: NewBoat): Promise<void>;
  changeBoat(id: string, boat: NewBoat): Promise<void>; // brak wiersza -> NotFoundError
  removeBoat(id: string): Promise<void>;
  // te same cztery operacje dla akwenów
}

function supabaseSailorData(db: SupabaseClient, userId: string): SailorData;
```

`requireSession` zwraca `{ user, data: SailorData }` zamiast klienta bazy. Mapowania `toBoat`, `toWaterBody` i `toThresholds` stają się prywatne w adapterze.

## Dowód izolacji

| Plik                                                 | Zna dostęp do danych dziś | Po zmianie          |
| ---------------------------------------------------- | ------------------------- | ------------------- |
| `sailing.ts` (adapter)                               | tak                       | tak                 |
| `session.ts`                                         | tak                       | tak, tworzy adapter |
| `boats.astro`, `water-bodies.astro`, `profile.astro` | tak                       | nie                 |
| `dashboard.astro`                                    | przekazuje klienta dalej  | nie                 |

**Kryterium sukcesu:** `rg "db\b|\.from\(" src/pages --glob "*.astro"` nic nie zwraca.

## Plan faz

1. Test e2e: edycja usuniętej łodzi pokazuje błąd (dziś nie przejdzie).
2. Port i adapter; `sailing.ts` przejmuje zapis łodzi.
3. Przełączenie `boats.astro`, potem `water-bodies.astro` i `profile.astro`.
4. `requireSession` przestaje zwracać klienta bazy.

Ta zmiana jest druga w kolejności, po ocenie wyjścia, bo nie dotyka werdyktu.
