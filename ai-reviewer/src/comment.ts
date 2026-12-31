import type { Review } from "./review-schema.ts";

const CRITERIA: [keyof Review, string][] = [
  ["implementationCorrectness", "Poprawność"],
  ["idiomaticity", "Idiomatyczność"],
  ["complexity", "Złożoność"],
  ["testRiskCoverage", "Testy względem ryzyka"],
  ["documentation", "Dokumentacja"],
  ["securitySafety", "Bezpieczeństwo"],
];

export function renderComment(review: Review): string {
  const rows = CRITERIA.map(([key, label]) => `| ${label} | ${String(review[key])}/10 |`);
  return [
    `## ${review.verdict === "pass" ? "✅" : "❌"} AI Code Review: ${review.verdict}`,
    review.summary,
    ["| Kryterium | Ocena |", "| --- | --- |", ...rows].join("\n"),
    "_Ponowne review: dodaj etykietę `ai-cr:review`._",
  ].join("\n\n");
}
