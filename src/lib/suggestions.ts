// Phase B1/B2 — Idea Coach suggestion cards + coach modes.
// Pure data + parsing + apply/undo logic: unit-testable, shared by client and server.
// Split-brain rule: chat only SUGGESTS cards; nothing applies until the user taps Apply.

import { parseCharacterProposal } from "./characterProposal";

export type SuggestionKind =
  | "name"
  | "class"
  | "style"
  | "lore"
  | "inventory"
  | "trait"
  | "beat"
  | "concept";

/** The five generator fields a card can touch — exactly one per card. */
export type GeneratorField = "name" | "classRole" | "style" | "lore" | "inventory";

export interface GeneratorFields {
  name: string;
  classRole: string;
  style: string;
  lore: string;
  inventory: string;
}

export interface Suggestion {
  id: string;
  kind: SuggestionKind;
  field: GeneratorField;
  label: string;
  value: string;
  /** trait/beat/concept append to lore instead of replacing it. */
  append: boolean;
}

const KIND_FIELD: Record<SuggestionKind, GeneratorField> = {
  name: "name",
  class: "classRole",
  style: "style",
  lore: "lore",
  inventory: "inventory",
  trait: "lore",
  beat: "lore",
  concept: "lore",
};

const KIND_LABEL: Record<SuggestionKind, string> = {
  name: "Name",
  class: "Class",
  style: "Style",
  lore: "Lore",
  inventory: "Gear",
  trait: "Trait",
  beat: "Story beat",
  concept: "Concept",
};

const APPEND_KINDS: ReadonlySet<SuggestionKind> = new Set(["trait", "beat", "concept"]);
const VALUE_CAPS: Record<GeneratorField, number> = {
  name: 80,
  classRole: 80,
  style: 80,
  lore: 800,
  inventory: 400,
};

function isKind(raw: string): raw is SuggestionKind {
  return raw in KIND_FIELD;
}

function makeSuggestion(kind: SuggestionKind, rawValue: string, index: number): Suggestion | null {
  const field = KIND_FIELD[kind];
  const value = rawValue.trim().slice(0, VALUE_CAPS[field]);
  if (!value) return null;
  return {
    id: `${kind}-${index}-${value.slice(0, 24)}`,
    kind,
    field,
    label: KIND_LABEL[kind],
    value,
    append: APPEND_KINDS.has(kind),
  };
}

const SUGGESTION_BLOCK = /\[SUGGESTION\]([\s\S]*?)\[\/SUGGESTION\]/gi;

/**
 * Parse typed suggestion cards from model output.
 * Format per card:
 *   [SUGGESTION]
 *   Kind: name|class|style|lore|inventory|trait|beat|concept
 *   Value: <text, may span lines>
 *   [/SUGGESTION]
 * Legacy [CHARACTER_PROPOSAL] blocks become one card per non-empty field.
 * Malformed blocks produce NO cards (never fake ones) and stay in display text.
 */
export function parseSuggestions(text: string): Suggestion[] {
  const cards: Suggestion[] = [];
  let index = 0;
  for (const match of text.matchAll(SUGGESTION_BLOCK)) {
    const block = match[1];
    const kindMatch = block.match(/Kind:\s*([a-z]+)/i);
    const valueMatch = block.match(/Value:\s*([\s\S]*)$/i);
    if (!kindMatch || !valueMatch) continue;
    const kind = kindMatch[1].toLowerCase();
    if (!isKind(kind)) continue;
    const card = makeSuggestion(kind, valueMatch[1], index++);
    if (card) cards.push(card);
  }
  if (cards.length > 0) return cards;

  const proposal = parseCharacterProposal(text);
  if (!proposal) return [];
  const legacy: Array<[SuggestionKind, string]> = [
    ["name", proposal.name],
    ["class", proposal.classRole],
    ["style", proposal.style],
    ["lore", proposal.lore],
    ["inventory", proposal.inventory],
  ];
  for (const [kind, value] of legacy) {
    const card = makeSuggestion(kind, value, index++);
    if (card) cards.push(card);
  }
  return cards;
}

/** Remove only well-formed card/proposal blocks; malformed text degrades to plain text. */
export function stripSuggestionBlocks(text: string): string {
  let out = text;
  for (const match of text.matchAll(SUGGESTION_BLOCK)) {
    const block = match[1];
    const kindMatch = block.match(/Kind:\s*([a-z]+)/i);
    const hasValue = /Value:\s*\S/i.test(block);
    if (kindMatch && isKind(kindMatch[1].toLowerCase()) && hasValue) {
      out = out.replace(match[0], "");
    }
  }
  if (parseCharacterProposal(out)) {
    out = out.replace(/\[CHARACTER_PROPOSAL\][\s\S]*?\[\/CHARACTER_PROPOSAL\]/gi, "");
  }
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

export interface AppliedSuggestion {
  next: GeneratorFields;
  /** Prior value of the touched field — feed back through applyFieldValue to undo. */
  previous: string;
  field: GeneratorField;
}

/** Apply a card to exactly one field. Pure: input state is not mutated. */
export function applySuggestion(state: GeneratorFields, suggestion: Suggestion): AppliedSuggestion {
  const previous = state[suggestion.field];
  const value = suggestion.append && previous.trim()
    ? `${previous.trim()}\n${suggestion.value}`
    : suggestion.value;
  return {
    next: { ...state, [suggestion.field]: value.slice(0, VALUE_CAPS[suggestion.field] * 2) },
    previous,
    field: suggestion.field,
  };
}

/** Undo = restore the captured previous value on that one field. */
export function undoSuggestion(
  state: GeneratorFields,
  applied: Pick<AppliedSuggestion, "field" | "previous">
): GeneratorFields {
  return { ...state, [applied.field]: applied.previous };
}

// ---- B2 coach modes -------------------------------------------------------

export type CoachModeId = "brainstorm" | "names" | "traits" | "beats" | "what-if";

export interface CoachMode {
  id: CoachModeId;
  label: string;
  /** One-tap starter sent when the chip is tapped (blank → concept in ≤3 taps). */
  starter: string;
  /** Structured server instruction fragment for this mode. */
  instruction: string;
}

const CARD_FORMAT = `Emit each idea as its own card in exactly this format (no markdown fences):
[SUGGESTION]
Kind: <name|class|style|lore|inventory|trait|beat|concept>
Value: <the suggestion text>
[/SUGGESTION]
Cards are suggestions only — the user applies them field by field. Never claim anything was applied.`;

export const COACH_MODES: CoachMode[] = [
  {
    id: "brainstorm",
    label: "Brainstorm",
    starter: "Brainstorm a fresh character concept for me — name, class, and a hook.",
    instruction: `MODE: Brainstorm. Offer ONE complete fresh concept as separate cards: name, class, style, lore (2-3 sentences), inventory. ${CARD_FORMAT}`,
  },
  {
    id: "names",
    label: "Names",
    starter: "Give me five name options that fit this character.",
    instruction: `MODE: Names. Offer five distinct name options, one name card each, with a one-line flavor note after the cards. ${CARD_FORMAT}`,
  },
  {
    id: "traits",
    label: "Traits",
    starter: "Suggest personality traits, a virtue, and a flaw for this character.",
    instruction: `MODE: Traits. Offer 3-4 trait cards (virtue, flaw, obsession, tell), each one sentence, consistent with the current character. ${CARD_FORMAT}`,
  },
  {
    id: "beats",
    label: "Beats",
    starter: "Give me three story beats or hooks for this character.",
    instruction: `MODE: Beats. Offer three story-beat cards: a wound, a want, and a looming complication, each 1-2 sentences. ${CARD_FORMAT}`,
  },
  {
    id: "what-if",
    label: "What-if",
    starter: "What if this character's defining trait were inverted? Show me the twist.",
    instruction: `MODE: What-if. Invert one defining assumption about the character and offer the twist as concept/trait/lore cards. ${CARD_FORMAT}`,
  },
];

export function coachModeById(id: unknown): CoachMode | undefined {
  return COACH_MODES.find((m) => m.id === id);
}
