import { describe, expect, it } from "vitest";
import {
  applySuggestion,
  coachModeById,
  COACH_MODES,
  parseSuggestions,
  stripSuggestionBlocks,
  undoSuggestion,
  type GeneratorFields,
} from "../lib/suggestions";

const base: GeneratorFields = {
  name: "Old Name",
  classRole: "Fighter",
  style: "High Fantasy",
  lore: "Born in a harbor.",
  inventory: "Sword",
};

describe("parseSuggestions", () => {
  it("parses typed cards with kind, field, and append semantics", () => {
    const cards = parseSuggestions(`Here you go.
[SUGGESTION]
Kind: name
Value: Ada Voss
[/SUGGESTION]
[SUGGESTION]
Kind: trait
Value: Never lies, even when it costs her.
[/SUGGESTION]`);
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({ kind: "name", field: "name", value: "Ada Voss", append: false });
    expect(cards[1]).toMatchObject({ kind: "trait", field: "lore", append: true });
  });

  it("converts a legacy CHARACTER_PROPOSAL into one card per field", () => {
    const cards = parseSuggestions(`[CHARACTER_PROPOSAL]
Name: Ada Voss
Class: Hexblade
Style: Cyberpunk
Lore: Harbor-born oathbreaker.
Inventory: Ashen saber
[/CHARACTER_PROPOSAL]`);
    expect(cards.map((c) => c.field)).toEqual(["name", "classRole", "style", "lore", "inventory"]);
  });

  it("malformed output yields no fake cards and stays as plain text", () => {
    const malformed = `[SUGGESTION]
Kind: banana
Value: Nope
[/SUGGESTION]
[SUGGESTION]
Value: missing kind
[/SUGGESTION]
Just prose, no cards.`;
    expect(parseSuggestions(malformed)).toEqual([]);
    expect(stripSuggestionBlocks(malformed)).toContain("Just prose, no cards.");
    expect(stripSuggestionBlocks(malformed)).toContain("banana");
  });

  it("strips well-formed blocks from display text", () => {
    const text = `Intro
[SUGGESTION]
Kind: name
Value: Ada
[/SUGGESTION]
Outro`;
    expect(stripSuggestionBlocks(text)).toBe("Intro\n\nOutro");
  });
});

describe("apply + undo", () => {
  it("a name card applies to exactly one field", () => {
    const [card] = parseSuggestions("[SUGGESTION]\nKind: name\nValue: Ada Voss\n[/SUGGESTION]");
    const applied = applySuggestion(base, card);
    expect(applied.next.name).toBe("Ada Voss");
    expect(applied.next.classRole).toBe(base.classRole);
    expect(applied.next.lore).toBe(base.lore);
    expect(applied.previous).toBe("Old Name");
    expect(base.name).toBe("Old Name"); // input not mutated
  });

  it("trait cards append to lore; undo restores the prior value exactly", () => {
    const [card] = parseSuggestions("[SUGGESTION]\nKind: trait\nValue: Fears deep water.\n[/SUGGESTION]");
    const applied = applySuggestion(base, card);
    expect(applied.next.lore).toBe("Born in a harbor.\nFears deep water.");
    const undone = undoSuggestion(applied.next, applied);
    expect(undone).toEqual(base);
  });

  it("undo after replace restores empty prior value", () => {
    const empty = { ...base, name: "" };
    const [card] = parseSuggestions("[SUGGESTION]\nKind: name\nValue: Ada\n[/SUGGESTION]");
    const applied = applySuggestion(empty, card);
    expect(undoSuggestion(applied.next, applied).name).toBe("");
  });
});

describe("coach modes", () => {
  it("ships the five B2 modes, each with starter + card-format instruction", () => {
    expect(COACH_MODES.map((m) => m.id)).toEqual(["brainstorm", "names", "traits", "beats", "what-if"]);
    for (const mode of COACH_MODES) {
      expect(mode.starter.length).toBeGreaterThan(10);
      expect(mode.instruction).toContain("[SUGGESTION]");
    }
  });

  it("allowlist rejects unknown modes", () => {
    expect(coachModeById("names")?.label).toBe("Names");
    expect(coachModeById("evil-mode")).toBeUndefined();
    expect(coachModeById(undefined)).toBeUndefined();
  });
});
