/**
 * Intake Agent: Parse raw user input into structured intent.
 * Tries LLM first; falls back to deterministic parser when unavailable.
 */

import { normalizeReminderTitle } from "@/lib/format";
import { parseIntentWithLLM } from "./llm";
import { parseIntentFallback } from "./parser";
import type { ParsedIntent } from "@/types";

export interface IntakeResult {
  parsed: ParsedIntent;
  llm_available: boolean;
  llm_summary: string | null;
}

export async function intake(rawInput: string): Promise<IntakeResult> {
  const nowIso = new Date().toISOString();

  const { parsed: llmParsed, llm_available } = await parseIntentWithLLM(
    rawInput,
    nowIso
  );

  const fallbackParsed = parseIntentFallback(rawInput);

  let parsed: ParsedIntent = llm_available
    ? {
        ...fallbackParsed,
        ...Object.fromEntries(
          Object.entries(llmParsed).filter(
            ([_, v]) => v != null && v !== ""
          )
        ),
      } as ParsedIntent
    : fallbackParsed;

  // Never keep "in mins" / "in N mins" in title (LLM sometimes returns it)
  if (parsed.title) parsed.title = normalizeReminderTitle(parsed.title);

  const llm_summary =
    llm_available && parsed.title
      ? `Reminder: ${parsed.title}${parsed.scheduled_time ? ` at ${parsed.scheduled_time}` : ""}${parsed.recurrence !== "none" ? ` (${parsed.recurrence})` : ""}`
      : null;

  return { parsed, llm_available, llm_summary };
}
