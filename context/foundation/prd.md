---
project: "Planer wyjścia na wodę"
version: 1
status: draft
created: 2026-12-31
context_type: greenfield
product_type: web-app
target_scale:
  users: small
  qps: low
  data_volume: small
timeline_budget:
  mvp_weeks: 1
  hard_deadline: 2027-01-10
  after_hours_only: true
---

# PRD: Planer wyjścia na wodę

## Vision & Problem Statement

Żeglarz rekreacyjny przed każdym wyjściem na wodę sprawdza prognozę w kilku aplikacjach i sam przekłada liczby (wiatr, porywy, kierunek) na decyzję, czy przy jego doświadczeniu i na jego łodzi wypłynięcie jest rozsądne. Robi to w pośpiechu, często rano przed wyjazdem nad wodę, i łatwo przeoczyć porywy albo wiatr wiejący od lądu, który utrudnia powrót do brzegu.

Ogólne serwisy pogodowe pokazują te same liczby każdemu. Nie wiedzą, czy patrzy na nie początkujący na małej łódce bez refu, czy doświadczony skipper na jachcie. Wartość produktu leży w przełożeniu prognozy na werdykt dopasowany do konkretnego żeglarza, łodzi i akwenu, z progami, które ustawia sam użytkownik.

## User & Persona

**Primary persona: Maciej, żeglarz rekreacyjny.** Pływa po jeziorach śródlądowych i na morzu przybrzeżnym, na różnych łodziach (własnych lub czarterowanych). Sięga po planer wieczorem przed wyjściem albo rano przed wyjazdem nad wodę, żeby szybko zdecydować: płynę, płynę z refem czy zostaję.

### Secondary persona
Kilku znajomych żeglarzy Macieja o różnym poziomie doświadczenia. Każdy ma własne konto, łodzie, akweny i progi.

## Success Criteria

### Primary
- Zalogowany żeglarz w mniej niż 30 sekund od otwarcia aplikacji widzi werdykt na najbliższe 12 godzin dla wybranej łodzi i akwenu.
- Werdykt nigdy nie jest „płyniemy”, gdy prognozowany średni wiatr przekracza próg żeglarza albo limit łodzi, ani gdy porywy przekraczają próg porywów żeglarza.

### Secondary
- Co najmniej trzech znajomych właściciela projektu założy konto i sprawdzi werdykt przed realnym wyjściem.

### Guardrails
- Brak danych prognozy nigdy nie daje zielonego werdyktu.
- Źródło danych pogodowych jest zawsze widoczne przy prognozie.
- Żeglarz nie widzi łodzi, akwenów ani progów innych użytkowników.

## User Stories

### US-01: Żeglarz sprawdza werdykt przed wyjściem

- **Given** zalogowany żeglarz z ustawionym profilem, co najmniej jedną łodzią i jednym akwenem
- **When** wybiera łódź i akwen na ekranie głównym
- **Then** widzi werdykt dla najbliższej godziny z powodem oraz pasek 12 godzin w kolorach werdyktu

#### Acceptance Criteria
- Każda godzina pokazuje średni wiatr i porywy w węzłach oraz w skali Beauforta, a także kierunek wiatru.
- Werdykt ma jedno zdanie powodu, np. „Porywy 5°B przekraczają Twój próg 4°B”.

### US-02: Silne porywy przy umiarkowanym wietrze

- **Given** żeglarz z progiem porywów 4°B i łódź z możliwością refowania
- **When** prognoza na daną godzinę ma wiatr 3°B i porywy 5°B
- **Then** werdykt dla tej godziny to „płyniemy z refem”

### US-03: Wiatr od lądu na morzu

- **Given** akwen typu morze z ustawionym sektorem kierunków „od lądu”
- **When** prognozowany wiatr wieje z tego sektora z siłą powyżej progu wiatru od lądu
- **Then** werdykt dla tej godziny to „zostajemy”, z powodem „wiatr od lądu”

### US-04: Brak danych prognozy

- **Given** zalogowany żeglarz z łodzią i akwenem
- **When** prognoza nie może zostać pobrana albo jest niekompletna dla danej godziny
- **Then** ta godzina ma status „brak danych”, a nie zielony werdykt

## Functional Requirements

### Konto i profil
- FR-001: Żeglarz can założyć konto i zalogować się adresem e-mail i hasłem. Priority: must-have
  > Socratic: Counter-argument considered: „dla garstki znajomych konto to zbędny próg wejścia”. Resolution: kept; każdy żeglarz ma inne progi i łodzie, więc dane muszą być oddzielone.
- FR-002: Żeglarz can ustawić poziom doświadczenia oraz własne progi wiatru i porywów (domyślnie wypełniane z poziomu). Priority: must-have
  > Socratic: Counter-argument considered: „wystarczą stałe progi dla trzech poziomów”. Resolution: kept; personalizacja progów to główna wartość produktu.

### Łodzie
- FR-003: Żeglarz can dodać, przeglądać, edytować i usuwać łodzie (nazwa, typ, możliwość refowania, górna granica wiatru). Priority: must-have
  > Socratic: Counter-argument considered: „jedna łódź na żeglarza by wystarczyła”. Resolution: kept; persona pływa na różnych łodziach.

### Akweny
- FR-004: Żeglarz can dodać, przeglądać, edytować i usuwać akweny (nazwa, współrzędne, typ: jezioro lub morze, sektor kierunków wiatru od lądu). Priority: must-have
  > Socratic: Counter-argument considered: „wybór miejsca na mapie byłby wygodniejszy”. Resolution: kept bez mapy; mapy są poza MVP, współrzędne wystarczą.

### Prognoza i werdykt
- FR-005: Żeglarz can zobaczyć prognozę średniego wiatru, porywów i kierunku na najbliższe 12 godzin dla wybranego akwenu. Priority: must-have
  > Socratic: Counter-argument considered: „ręczne wpisywanie prognozy byłoby prostsze”. Resolution: kept automatyczne pobieranie; użytkownik wybrał wersję z publicznym API pogodowym.
- FR-006: Żeglarz can zobaczyć werdykt dla każdej godziny (płyniemy / płyniemy z refem / zostajemy / brak danych) dla wybranej łodzi i akwenu wraz z jednozdaniowym powodem. Priority: must-have
  > Socratic: Counter-argument considered: „werdykt może dać fałszywe poczucie bezpieczeństwa”. Resolution: kept; produkt wspiera decyzję skippera i pokazuje powód oraz surowe liczby.
- FR-007: Żeglarz can przełączać jednostki prezentacji wiatru między węzłami a skalą Beauforta. Priority: nice-to-have
  > Socratic: Counter-argument considered: „pokazywanie obu jednostek naraz wystarczy”. Resolution: demoted to nice-to-have; MVP pokazuje obie jednostki jednocześnie.
- FR-008: Żeglarz can ocenić odbyte wyjście („w sam raz”, „za mocno”, „za słabo”), a aplikacja delikatnie koryguje jego progi. Priority: nice-to-have
  > Socratic: Counter-argument considered: „automatyczna korekta progów może je rozjechać”. Resolution: nice-to-have, po MVP.

## Non-Functional Requirements

- Żeglarz widzi werdykt na 12 godzin w mniej niż 3 sekundy od wyboru łodzi i akwenu przy typowym połączeniu mobilnym.
- Godzina bez kompletnych danych prognozy nigdy nie jest prezentowana jako „płyniemy”.
- Przy każdej prognozie widnieje źródło danych pogodowych zgodnie z jego licencją.
- Dane jednego żeglarza (łodzie, akweny, progi) nie są widoczne dla innych użytkowników.
- Interfejs jest w pełni używalny na ekranie telefonu o szerokości 360 px.

## Business Logic

Dla każdej godziny prognozy aplikacja wydaje werdykt „płyniemy”, „płyniemy z refem” albo „zostajemy” jako najgorszą z ocen kryteriów: wiatru i porywów względem progów żeglarza i łodzi, porywistości oraz wiatru od lądu.

Wejścia, które podaje użytkownik: poziom doświadczenia i progi wiatru oraz porywów (w skali Beauforta), dla łodzi możliwość refowania i górną granicę wiatru, dla akwenu typ i sektor kierunków „od lądu”. Wejście zewnętrzne to prognoza godzinowa dla współrzędnych akwenu: średni wiatr, porywy i kierunek.

Ocena kryteriów: wiatr powyżej progu żeglarza lub granicy łodzi daje czerwony. Porywy powyżej progu porywów żeglarza albo porywy ponad 50% silniejsze od średniego wiatru dają żółty. Wiatr wiejący z sektora „od lądu” z siłą powyżej progu wiatru od lądu (domyślnie 4°B dla morza) daje czerwony. Dla łodzi bez możliwości refowania ocena żółta zamienia się w czerwoną. Brak danych dla godziny daje status „brak danych”. Użytkownik widzi werdykt z powodem na ekranie głównym, godzina po godzinie.

## Access Control

Logowanie adresem e-mail i hasłem; płaski model ról — każdy zalogowany żeglarz ma te same uprawnienia. Każdy widzi i zmienia wyłącznie własny profil, łodzie i akweny. Rejestracja jest otwarta (link przekazywany znajomym). Niezalogowany użytkownik wchodzący na dowolny ekran aplikacji trafia na ekran logowania.

## Non-Goals

- Brak powiadomień i alertów — żeglarz sprawdza werdykt sam, gdy go potrzebuje.
- Brak map i wyboru akwenu na mapie — akwen definiowany współrzędnymi.
- Brak natywnej aplikacji mobilnej — tylko responsywna aplikacja webowa.
- Brak pływów, fal i prądów — werdykt opiera się wyłącznie na wietrze, porywach i kierunku.
- Brak własnego modelu prognozy pogody — korzystamy z publicznie dostępnej prognozy.

## Open Questions

1. ~~Czy łódź bez możliwości refowania przy werdykcie żółtym ma dostawać czerwony?~~ — Rozstrzygnięte 2026-12-31 przez użytkownika: tak, żółty zmienia się na „zostajemy”.
2. ~~Jaki jest domyślny próg wiatru od lądu dla akwenu typu morze?~~ — Rozstrzygnięte 2026-12-31 przez użytkownika: 4°B, edytowalny per akwen.
3. ~~Czy limit wiatru łodzi obejmuje porywy?~~ — Rozstrzygnięte 2026-12-31 przez użytkownika: nie, limit łodzi dotyczy tylko średniego wiatru; porywy ocenia próg żeglarza.
4. ~~Czy reguła „porywy ponad 50% silniejsze od wiatru” działa przy bardzo słabym wietrze?~~ — Rozstrzygnięte 2026-12-31 przez użytkownika: tak, przy każdym wietrze, także przy ciszy.
5. ~~Co z akwenem typu morze bez sektora „od lądu”?~~ — Rozstrzygnięte 2026-12-31 przez użytkownika: bez zmian. Reguła wiatru od lądu działa tylko tam, gdzie żeglarz podał sektor; odpowiada za to on.

6. **Cross-check status: passed** — wszystkie pytania domenowe rozstrzygnięte 2026-12-31. Owner: user.
