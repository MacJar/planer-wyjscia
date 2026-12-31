import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { renderComment } from "./comment.ts";
import { reviewPullRequest } from "./reviewer.ts";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Brak zmiennej ${name}`);
  return value;
}

if (!process.env.CLAUDE_CODE_OAUTH_TOKEN) {
  throw new Error("Brak sekretu CLAUDE_CODE_OAUTH_TOKEN w ustawieniach repozytorium (Secrets and variables → Actions)");
}

const review = await reviewPullRequest(
  {
    title: process.env.PR_TITLE ?? "",
    body: process.env.PR_BODY ?? "",
    diff: readFileSync(required("DIFF_FILE"), "utf8"),
  },
  { repoDir: required("REPO_DIR"), model: process.env.REVIEW_MODEL ?? "sonnet", log: console.log },
);

console.log(JSON.stringify(review, null, 2));
writeFileSync(required("COMMENT_FILE"), renderComment(review));
appendFileSync(required("GITHUB_OUTPUT"), `verdict=${review.verdict}\n`);
