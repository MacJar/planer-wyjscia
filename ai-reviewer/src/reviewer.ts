import { randomUUID } from "node:crypto";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { buildPrompt, isCut, SYSTEM_PROMPT, type ReviewInput } from "./prompt.ts";
import { REVIEW_JSON_SCHEMA, REVIEW_SCHEMA, type Review } from "./review-schema.ts";

export interface ReviewOptions {
  /** Repository checkout the agent may read. */
  repoDir: string;
  model: string;
  log?: (line: string) => void;
}

/** The JSON schema cannot carry the 1-10 range (see review-schema.ts), so it is checked on the answer. */
export function parseReview(output: unknown): Review {
  const review = REVIEW_SCHEMA.parse(output);
  for (const [name, value] of Object.entries(review)) {
    if (typeof value === "number" && !(value >= 1 && value <= 10))
      throw new Error(`Ocena ${name}=${value} jest poza skalą 1-10`);
  }
  return review;
}

/** Nobody reviewed the part beyond the limit, so such a change cannot pass, whatever the agent says. */
export function failIfCut(review: Review, diff: string): Review {
  if (!isCut(diff)) return review;
  const note = "**Diff jest za duży i agent widział tylko jego początek. Podziel pull request.**";
  return { ...review, verdict: "fail", summary: `${note}\n\n${review.summary}` };
}

export async function reviewPullRequest(input: ReviewInput, options: ReviewOptions): Promise<Review> {
  const log = options.log ?? (() => undefined);
  const run = query({
    prompt: buildPrompt(input, randomUUID()),
    options: {
      cwd: options.repoDir,
      model: options.model,
      systemPrompt: SYSTEM_PROMPT,
      // Read-only, inside the checkout: dontAsk denies whatever would need approval, such as /proc or $HOME.
      tools: ["Read", "Grep", "Glob"],
      permissionMode: "dontAsk",
      // Hooks, settings and MCP servers from the reviewed branch must not run here.
      settingSources: [],
      strictMcpConfig: true,
      maxTurns: 40,
      outputFormat: { type: "json_schema", schema: REVIEW_JSON_SCHEMA as Record<string, unknown> },
    },
  });

  for await (const message of run) {
    if (message.type === "assistant") {
      for (const block of message.message.content) {
        if (block.type === "tool_use") log(`${block.name} ${JSON.stringify(block.input)}`);
      }
    }
    if (message.type === "result") {
      if (message.subtype !== "success" || message.is_error) {
        throw new Error(`Agent nie dokończył review: ${"result" in message ? message.result : message.subtype}`);
      }
      log(`Tury: ${message.num_turns}, czas: ${Math.round(message.duration_ms / 1000)} s`);
      return failIfCut(parseReview(message.structured_output), input.diff);
    }
  }
  throw new Error("Agent zakończył pracę bez wyniku");
}
