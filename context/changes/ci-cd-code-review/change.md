---
change_id: ci-cd-code-review
title: Code review agentem na każdym pull requeście
status: implementing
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
- Pull requesty z forków są pomijane, bo GitHub nie przekazuje im sekretów.
- Skille kursu i pliki blokad są wyłączone z diffa.

Poza zakresem: ewaluacja promptu w promptfoo i obowiązkowy check w ustawieniach gałęzi.
