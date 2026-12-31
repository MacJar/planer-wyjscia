# Słownik domeny

Przeczytaj, zanim nazwiesz coś w kodzie, planie albo teście.

| Termin           | Znaczy                                          | W kodzie                                   | Nie nazywaj tego            |
| ---------------- | ----------------------------------------------- | ------------------------------------------ | --------------------------- |
| Werdykt          | odpowiedź na jedną godzinę                      | `Verdict`: `go`, `reef`, `stay`, `no-data` | status, wynik, rekomendacja |
| Powód            | jedno zdanie do werdyktu                        | `reason`                                   | opis, komunikat błędu       |
| Próg żeglarza    | akceptowany wiatr i porywy                      | `SailorThresholds`                         | limit                       |
| Limit łodzi      | górna granica średniego wiatru                  | `Boat.maxWindBft`                          | próg                        |
| Porywistość      | porywy ponad 50% silniejsze od średniego wiatru | `gusty`                                    | silny wiatr                 |
| Sektor „od lądu" | kierunki, z których wiatr spycha od brzegu      | `offshoreSector`                           | wiatr od morza              |
| Akwen            | jezioro albo morze, na którym się pływa         | `WaterBody`                                | lokalizacja, spot           |
| Godzina prognozy | pomiary na jedną godzinę                        | `ForecastHour`                             | slot                        |
| Ocena wyjścia    | werdykty na 12 godzin dla łodzi i akwenu        | `OutingAssessment`, `assessOuting`         | prognoza                    |
| Brak danych      | niekompletna godzina prognozy                   | `no-data`                                  | zero, cisza                 |
