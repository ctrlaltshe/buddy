/**
 * Strip "in N mins", "in mins", "in N minutes", "in minutes" from reminder titles
 * so we never display the raw phrase when relative time was parsed separately.
 */
export function normalizeReminderTitle(title: string): string {
  return title
    .replace(/\s+in\s+\d*\s*min(?:ute)?s?\s*$/i, "")
    .replace(/\s+in\s+min(?:ute)?s?\s*$/i, "")
    .trim() || title;
}
