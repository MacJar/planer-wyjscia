import type { HourVerdict, Verdict } from "./types";

const FROM_THEN: Record<Verdict, string> = {
  go: "płyniemy",
  reef: "płyniemy z refem",
  stay: "zostajemy",
  "no-data": "brak danych",
};

const clock = (time: string) => time.slice(11, 16);

/** One sentence on what changes after the current hour. It only restates verdicts and never softens them. */
export function describeChanges(verdicts: HourVerdict[]): string {
  if (verdicts.length < 2) return "";
  const changes = verdicts.filter((v, i) => i > 0 && v.verdict !== verdicts[i - 1].verdict);
  if (changes.length === 0) return `Bez zmian do ${clock(verdicts[verdicts.length - 1].time)}.`;
  // The first "stay" and the first gap in the data are always named, however late they come:
  // neither may hide behind "further changes".
  const mustName = [changes.find((v) => v.verdict === "stay"), changes.find((v) => v.verdict === "no-data")];
  const named = changes.filter((v, i) => i < 2 || mustName.includes(v));
  const shown = named.map((v) => `od ${clock(v.time)} ${FROM_THEN[v.verdict]}`);
  const sentence = shown.join(", ");
  const more = changes.length > shown.length ? ", z kolejnymi zmianami po drodze" : "";
  return `${sentence[0].toUpperCase()}${sentence.slice(1)}${more}.`;
}
