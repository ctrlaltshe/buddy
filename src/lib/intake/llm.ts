/**
 * Intake Agent: LLM-based intent parsing.
 * Uses OpenAI with structured output for reminder extraction.
 */

import OpenAI from "openai";
import type { ParsedIntent } from "@/types";

const SCHEMA = {
  title: "string - short reminder title only (e.g. 'go for a walk'). For 'in N mins' do NOT include 'in N mins' in title.",
  scheduled_time: "HH:mm or null. Use only for clock times like 'at 8pm', not for 'in 10 mins'.",
  scheduled_date: "YYYY-MM-DD or null",
  recurrence: "none|daily|weekly|weekdays|monthly",
  description: "string or null",
  relative_minutes: "number or null. Set to N when user says 'in N mins'; set to 0 for 'now' or 'from now'.",
};

export async function parseIntentWithLLM(
  rawInput: string,
  nowIso: string
): Promise<{ parsed: ParsedIntent; llm_available: boolean }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { parsed: {} as ParsedIntent, llm_available: false };
  }

  const openai = new OpenAI({ apiKey });

  const prompt = `You are a reminder parser. Extract structured data from the user's message.
Output valid JSON only, no markdown. Schema: ${JSON.stringify(SCHEMA)}
Rules: For "in N mins/minutes" set relative_minutes to N. For "now" or "from now" set relative_minutes to 0. Put only the task in title (no "in 5 mins", "from now", etc.).
User message: "${rawInput}"
Current date/time: ${nowIso}

Respond with only the JSON object.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
      max_tokens: 200,
    });

    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) throw new Error("Empty response");

    // Strip markdown code blocks if present
    const jsonStr = content.replace(/^```json?\s*|\s*```$/g, "");
    const parsed = JSON.parse(jsonStr) as ParsedIntent;

    if (!parsed.title) parsed.title = "Reminder";
    if (!parsed.recurrence) parsed.recurrence = "none";
    if (parsed.relative_minutes != null && parsed.relative_minutes > 60 * 24)
      parsed.relative_minutes = 60 * 24;

    return { parsed, llm_available: true };
  } catch {
    return { parsed: {} as ParsedIntent, llm_available: false };
  }
}
