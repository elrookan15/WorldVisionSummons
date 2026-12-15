import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildQuickPresetSheet } from "../lib/quickPreset";
import type { SheetPreset } from "../types";

const preset: SheetPreset = {
  name: "Kenshiro — Rust-Blade Ronin",
  style: "Samurai Era",
  category: "Combat & Martial",
  charName: "Kenshiro",
  charClass: "Wasteland Ronin",
  lore: "A masterless warrior wandering the scorched plains of the Shattered Empire, carrying a blade forged from ancient rail tracks and bound by an unyielding bushido of survival.",
  items: "Rail-Steel Katana,Tattered Haori,Whetstone of Iron,Dried Plum Flask",
};

function blankStrings(value: unknown, at = "sheet"): string[] {
  if (typeof value === "string") return value.trim() ? [] : [at];
  if (Array.isArray(value)) {
    return value.length
      ? value.flatMap((v, i) => blankStrings(v, `${at}[${i}]`))
      : [`${at} (empty array)`];
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => blankStrings(v, `${at}.${k}`));
  }
  return [];
}

describe("quick preset library selection", () => {
  it("populates every section/category from the preset, anchored to its identity", () => {
    const sheet = buildQuickPresetSheet(preset);
    expect(blankStrings(sheet)).toEqual([]);
    expect(sheet.name).toBe("Kenshiro");
    expect(sheet.sheet_style).toBe("Samurai Era");
    expect(sheet.overview.classRole).toContain("Wasteland Ronin");
    expect(sheet.lore.backstory).toContain("Shattered Empire");
    expect(sheet.equipment.items).toContain("Rail-Steel Katana");
    expect(sheet.equipment.primaryWeapon).toContain("Rail-Steel Katana");
    expect(sheet.abilities.length).toBeGreaterThanOrEqual(3);
    expect(sheet.skills.length).toBeGreaterThanOrEqual(5);
    expect(sheet.stats).toHaveLength(6);
    expect(sheet.derivedStats.passives.length).toBeGreaterThanOrEqual(3);
    // Narrative categories are detailed, not bare labels.
    for (const text of [
      sheet.lore.childhood, sheet.lore.motivations, sheet.lore.secrets,
      sheet.weaknesses, sheet.magic, sheet.personality.traits,
      sheet.relationships.allies, sheet.signatureAttributes.reputation,
    ]) expect(text.length).toBeGreaterThan(80);
  });

  it("is deterministic per preset and differs between presets", () => {
    expect(buildQuickPresetSheet(preset)).toEqual(buildQuickPresetSheet(preset));
    const other = buildQuickPresetSheet({ ...preset, charName: "Mirela", name: "Mirela — Thornwood Druid", style: "Feywild Bloom", charClass: "Thornwood Druid" });
    expect(other.name).toBe("Mirela");
    expect(other.lore.secrets).not.toBe(buildQuickPresetSheet(preset).lore.secrets);
  });

  it("library holds 60 presets with unique names, including the four new arrivals", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    const block = app.slice(app.indexOf("const PRESETS"), app.indexOf("export default function App"));
    const names = [...block.matchAll(/^\s+name: "([^"]+)"/gm)].map((m) => m[1]);
    expect(names).toHaveLength(60);
    expect(new Set(names).size).toBe(60);
    for (const arrival of ["Iirquilas", "Yemmit", "Aulgoreen", "Jontom"]) {
      expect(block).toContain(`charName: "${arrival}"`);
    }
    expect(block).toContain("Werewolf");
    expect(block).toContain("Vampire Overlord");
    expect(block).toContain("Dragon");
    expect(block).toContain("Dwarf Pirate/Mage");
    expect(block).not.toContain("Dworf");
  });

  it("applyPreset replaces the whole sheet and blanks the portrait until summon/generate", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    const apply = app.slice(app.indexOf("const applyPreset"), app.indexOf("const handleApplyProposal"));
    expect(apply).toContain("buildQuickPresetSheet(preset)");
    expect(apply).toContain("setSheetData(sheet)");
    expect(apply).toContain("setImageUrl(null)");
    expect(apply).toContain("setPortraitAwaitingSummon(true)");
    expect(apply).toContain("setPortraitVariants([])");
    expect(apply).toContain("setIdentityLock(false)");
    expect(apply).toContain("setActiveCodexId(null)");
    // Blank means blank: no procedural fallback while awaiting summon.
    expect(app).toContain("portraitAwaitingSummon && !imageUrl ? null");
    expect(app).toContain("No portrait yet");
    // Summon/generate clears the blank state.
    expect(app).toContain("setPortraitAwaitingSummon(false)");
  });
});
