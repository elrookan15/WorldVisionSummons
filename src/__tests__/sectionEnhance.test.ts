import { describe, expect, it } from "vitest";
import { buildQuickPresetSheet } from "../lib/quickPreset";
import { EXAMPLE_CHARACTER } from "../lib/exampleCharacter";
import { validateSheetConsistency } from "../lib/sheetConsistency";
import {
  applySectionSlice, buildSectionEnhancePrompt, enhanceSectionById,
  proceduralSectionEnhance, sanitizeSectionSlice, sectionSlice,
} from "../lib/sectionEnhance";
import { detailLevelGuidance, normalizeDetailLevel, trimForDetailLevel } from "../lib/detailLevel";

const sheet = () => buildQuickPresetSheet(EXAMPLE_CHARACTER);

describe("example character", () => {
  it("builds a complete, consistency-clean sheet with no AI call", () => {
    const s = sheet();
    expect(s.name).toBe("Mara Voss");
    expect(s.lore.backstory).toContain("broken promises");
    expect(s.abilities.length).toBeGreaterThan(0);
    expect(s.equipment.primaryWeapon).toBeTruthy();
    expect(validateSheetConsistency(s).filter((i) => i.severity === "error")).toEqual([]);
  });
});

describe("section enhance", () => {
  it("knows all 8 sections", () => {
    for (const id of ["identity","figure","lore","abilities","equipment","personality","bonds","stats"]) {
      expect(enhanceSectionById(id)).toBeTruthy();
    }
    expect(enhanceSectionById("nope")).toBeUndefined();
  });

  it("prompt carries instruction, genre lock, and only the section slice", () => {
    const prompt = buildSectionEnhancePrompt({ sectionId: "lore", instruction: "Make it darker", sheet: sheet() });
    expect(prompt).toContain("Make it darker");
    expect(prompt).toContain("Lore & Backstory");
    expect(prompt).toContain("backstory");
    expect(prompt).not.toContain("primaryWeapon");
  });

  it("sanitize drops foreign keys and merges partial objects without blanking siblings", () => {
    const s = sheet();
    const clean = sanitizeSectionSlice("lore", { lore: { backstory: "New darker tale." }, equipment: { primaryWeapon: "HACK" }, name: "HACK" }, sectionSlice(s, "lore"));
    expect(clean).toBeTruthy();
    expect((clean!.lore as any).backstory).toBe("New darker tale.");
    expect((clean!.lore as any).childhood).toBe(s.lore.childhood);
    expect(clean!.equipment).toBeUndefined();
    expect(clean!.name).toBeUndefined();
  });

  it("apply changes only that section", () => {
    const s = sheet();
    const next = applySectionSlice(s, "bonds", { relationships: { ...s.relationships, allies: "The Veil Wardens, sworn and secret." } });
    expect(next.relationships.allies).toContain("Veil Wardens");
    expect(next.name).toBe(s.name);
    expect(next.lore.backstory).toBe(s.lore.backstory);
    expect(next.equipment).toEqual(s.equipment);
  });

  it("procedural fallback produces a previewable slice", () => {
    const s = sheet();
    const value = proceduralSectionEnhance("personality", "more haunted", s);
    expect(JSON.stringify(value)).toContain("more haunted");
  });
});

describe("detail level", () => {
  it("normalizes and maps guidance", () => {
    expect(normalizeDetailLevel("low")).toBe("low");
    expect(normalizeDetailLevel("bogus")).toBe("medium");
    expect(detailLevelGuidance("low")).toContain("LOW");
    expect(detailLevelGuidance("high")).toContain("HIGH");
    expect(detailLevelGuidance("medium")).toContain("MEDIUM");
  });
  it("trims only on low", () => {
    const text = "First sentence here. Second sentence follows with more detail.";
    expect(trimForDetailLevel(text, "low")).toBe("First sentence here.");
    expect(trimForDetailLevel(text, "medium")).toBe(text);
  });
});
