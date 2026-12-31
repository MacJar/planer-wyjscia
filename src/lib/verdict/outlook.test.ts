import { describe, expect, it } from "vitest";
import { describeChanges } from "./outlook";
import type { Verdict } from "./types";

const day = (...verdicts: Verdict[]) =>
  verdicts.map((verdict, i) => ({ time: `2027-01-05T${String(10 + i)}:00`, verdict, reason: "" }));

describe("describeChanges", () => {
  it.each<[Verdict[], string]>([
    [["go", "go", "go"], "Bez zmian do 12:00."],
    [["go", "reef", "stay"], "Od 11:00 płyniemy z refem, od 12:00 zostajemy."],
    [["stay", "stay", "go"], "Od 12:00 płyniemy."],
    [["go", "no-data"], "Od 11:00 brak danych."],
    [["go", "reef", "stay", "go"], "Od 11:00 płyniemy z refem, od 12:00 zostajemy, z kolejnymi zmianami po drodze."],
    [["go", "reef", "go", "no-data"], "Od 11:00 płyniemy z refem, od 12:00 płyniemy, od 13:00 brak danych."],
    [["go", "reef", "go", "stay"], "Od 11:00 płyniemy z refem, od 12:00 płyniemy, od 13:00 zostajemy."],
  ])("%j → %s", (verdicts, sentence) => {
    expect(describeChanges(day(...verdicts))).toBe(sentence);
  });

  it("says nothing without a forecast", () => {
    expect(describeChanges([])).toBe("");
  });
});
