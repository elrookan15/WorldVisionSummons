export type DetailLevel = "low" | "medium" | "high";

export const DETAIL_LEVELS: Array<{ id: DetailLevel; label: string; hint: string }> = [
  { id: "low", label: "Low", hint: "Terse, table-ready" },
  { id: "medium", label: "Med", hint: "Standard depth" },
  { id: "high", label: "High", hint: "Rich, novelistic" },
];

export function normalizeDetailLevel(value: unknown): DetailLevel {
  return value === "low" || value === "high" ? value : "medium";
}

/** Prompt guidance injected into sheet generation. Medium = prior behavior. */
export function detailLevelGuidance(level: DetailLevel): string {
  switch (level) {
    case "low":
      return "DETAIL LEVEL LOW: keep every text field terse and table-ready. One short sentence per narrative field, no subplots, no decorative flourishes. Favor concrete facts over atmosphere.";
    case "high":
      return "DETAIL LEVEL HIGH: write rich, novelistic depth. Four to six sentences per narrative field with specific names, places, sensory detail, layered motivations, and hooks a game master can use. Every field should reward a second read.";
    default:
      return "DETAIL LEVEL MEDIUM: standard depth, two to three sentences per narrative field, specific but not exhaustive.";
  }
}

/** Instant Summon enrichment: trim narrative fields for Low, leave Med/High as generated. */
export function trimForDetailLevel(text: string, level: DetailLevel): string {
  if (level !== "low" || !text) return text;
  const first = text.match(/^[^.!?]+[.!?]/)?.[0]?.trim();
  return first && first.length >= 20 ? first : text;
}
