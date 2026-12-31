---
change_id: ci-cd-code-review
title: Code review agentem na każdym pull requeście
status: implemented
created: 2026-12-31
updated: 2026-12-31
archived_at: null
---

## Notes

Wymagania: `requirements.md` (lekcja M5L3). Kontrakt odpowiedzi pochodzi z szablonu M5L2.

Decyzje:

- Dostawca: subskrypcja Claude przez Claude Agent SDK i sekret `CLAUDE_CODE_OAUTH_TOKEN`, zamiast OpenRouter z szablonu. Wybór właściciela repo.
- Agent ma tylko odczyt plików w katalogu repozytorium. Nie ma powłoki, sieci ani zapisu, bo treść pull requesta to niezaufane dane.
- Bramka czyta pole `verdict`, nigdy tekst podsumowania.
- Pull requesty z forków nie dostają sekretów, więc agent ich nie ocenia. One i zdarzenia z obcą etykietą kończą się pominiętym jobem, który GitHub liczy jako zaliczony. Trzeba to zmienić, zanim check stanie się obowiązkowy.
- Agent i jego prompt pochodzą z `main`, więc pull request nie zmienia własnego recenzenta. Sam plik workflow nadal pochodzi z gałęzi PR-a; przy jednym właścicielu repo to akceptowalne.
- Treść skilli, promptów kursu i plików blokad jest wyłączona z diffa, ale lista zmienionych plików obejmuje wszystko.

Poza zakresem: ewaluacja promptu w promptfoo (zestawu jeszcze nie ma, więc zmianę promptu sprawdza próbny pull request) i obowiązkowy check w ustawieniach gałęzi.

Próba: PR #9 podstawia średni wiatr w miejsce brakujących porywów. Lint, testy i e2e przeszły, a agent dał `fail` i wskazał fałszywe „płyniemy" oraz lukę w testach. PR nie jest do scalenia; brakujący test dodano w PR #8.
