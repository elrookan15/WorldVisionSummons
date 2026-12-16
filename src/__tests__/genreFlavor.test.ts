import { describe, expect, it } from "vitest";
import {
  autofillCategoryById,
  buildCategoryAutofillPrompt,
  generateCategoryFallback,
} from "../lib/categoryAutofill";
import {
  generateFedorovInstantCharacter,
  resetFedorovInstantHistory,
  type GeneratedFedorovCharacter,
} from "../lib/fedorovInstantGenerator";
import {
  bodyWeightBand,
  describeBuildForMass,
  genreFlavorFor,
  listGenreFlavors,
  weightLbsFromLabel,
} from "../lib/genreFlavor";
import {
  archChronologerFieldPreamble,
  archChronologerSheetSystemInstruction,
} from "../lib/prompts/archChronologer";
import { repairSheetConsistency } from "../lib/sheetConsistency";
import type { UiSheetData } from "../lib/sheetMapper";
import { CANONICAL_SHEET_STYLES, canonicalizeSheetStyle } from "../lib/themeMap";

const FLAVOR_IDS = [
  "equipment.currency",
  "equipment.consumables",
  "equipment.relics",
  "equipment.utilityTools",
  "physical.marks",
  "physical.scars",
  "physical.clothing",
  "physical.voice",
  "personality.speech",
  "overview.age",
] as const;

function poolText(style: string): string {
  const flavor = genreFlavorFor(style);
  return [
    flavor.currencyLabel,
    flavor.formatCurrency(237),
    flavor.formatAge(34),
    flavor.metaphorDomain,
    ...flavor.consumables,
    ...flavor.marks,
    ...flavor.scars,
    ...flavor.speech,
    ...flavor.voice,
    ...flavor.clothing,
    ...flavor.utility,
    ...flavor.relics,
    ...flavor.foci,
  ].join("\n").toLowerCase();
}

function flavorBlob(generated: GeneratedFedorovCharacter): string {
  return [
    generated.equipment.currency,
    generated.equipment.consumables,
    generated.equipment.relics,
    generated.equipment.utilityTools,
    generated.physical.marks,
    generated.physical.scars,
    generated.physical.clothing,
    generated.physical.voice,
    generated.overview.age,
    generated.personality.speech,
  ].join("\n").toLowerCase();
}

function toSheet(generated: GeneratedFedorovCharacter): UiSheetData {
  return {
    name: generated.characterName,
    title: `${generated.characterClass} • Level ${generated.characterLevel}`,
    player: "Liacorian Bibori Instant Summon",
    sheet_style: canonicalizeSheetStyle(generated.sheetStyle),
    overview: { ...generated.overview },
    physical: { ...generated.physical },
    lore: { ...generated.lore },
    abilities: generated.abilities.map((ability) => ({ ...ability })),
    weaknesses: generated.weaknesses,
    skills: generated.skills.map((skill) => ({ ...skill })),
    magic: generated.magic,
    equipment: { ...generated.equipment },
    signatureAttributes: { ...generated.signatureAttributes },
    derivedStats: { ...generated.derivedStats, passives: [...generated.derivedStats.passives] },
    personality: { ...generated.personality },
    relationships: { ...generated.relationships },
    stats: generated.stats.map((stat) => ({ ...stat })),
  };
}

describe("genre flavor lock", () => {
  it("locks seeded flavor for every Visual Codex genre and keeps foreign pools out", () => {
    expect(listGenreFlavors()).toHaveLength(CANONICAL_SHEET_STYLES.length);
    const signatures = listGenreFlavors().map((entry) =>
      [entry.currencyToken, entry.consumables[0], entry.marks[0], entry.ageUnit, entry.metaphorDomain, entry.clothing[0]].join("|"),
    );
    expect(new Set(signatures).size).toBe(CANONICAL_SHEET_STYLES.length);

    for (const style of CANONICAL_SHEET_STYLES) {
      const flavor = genreFlavorFor(style);
      expect(flavor.style).toBe(style);
      const context = { sheetStyle: style, name: "Sample", characterClass: "Warden" };
      const first = FLAVOR_IDS.map((id) => generateCategoryFallback(id, context, 42));
      const second = FLAVOR_IDS.map((id) => generateCategoryFallback(id, context, 42));
      expect(second).toEqual(first);
      const blob = first.join("\n").toLowerCase();
      expect(blob, style).toContain(flavor.currencyToken);
      expect(blob, style).toContain(flavor.ageUnit);
      expect(blob, style).toContain(flavor.metaphorDomain.toLowerCase());
      expect(flavor.consumables.some((item) => blob.includes(item.toLowerCase())), style).toBe(true);
      expect(flavor.marks.some((item) => blob.includes(item.toLowerCase())), style).toBe(true);
      const owned = poolText(style);
      for (const term of flavor.forbidden) {
        expect(blob, `${style} fallback leaked "${term}"`).not.toContain(term);
        expect(owned, `${style} pool leaked "${term}"`).not.toContain(term);
      }
    }
  });

  it("passes each genre's flavor guidance into autofill and Arch-Chronologer prompts", () => {
    const category = autofillCategoryById("equipment.currency");
    expect(category).toBeDefined();
    if (!category) return;
    for (const style of CANONICAL_SHEET_STYLES) {
      const flavor = genreFlavorFor(style);
      const prompt = buildCategoryAutofillPrompt(category, { sheetStyle: style, name: "Sample" });
      expect(prompt).toContain(`Genre flavor lock (${style})`);
      expect(prompt.toLowerCase()).toContain(flavor.currencyToken);
      expect(archChronologerFieldPreamble(style).slice(0, 40).length).toBe(40);
      expect(archChronologerFieldPreamble(style)).toContain(`Genre flavor lock (${style})`);
      const system = archChronologerSheetSystemInstruction(style);
      expect(system).toContain("ONLY the JSON object");
      expect(system).toContain(`Genre flavor lock (${style})`);
    }
    expect(genreFlavorFor("neon ronin").style).toBe("Cyberpunk");
    expect(genreFlavorFor("").style).toBe("Gothic Dark Fantasy");
    expect(genreFlavorFor(null).style).toBe("Gothic Dark Fantasy");
  });

  it("keeps a cyberpunk juggernaut off crowns, kegs, tribal marks, winters, and wilderness metaphors", () => {
    resetFedorovInstantHistory();
    const generated = generateFedorovInstantCharacter([], {
      raceName: "Cyber-Augmented Netrunner",
      className: "Berserker Juggernaut",
    });
    expect(generated.characterRace).toBe("Cyber-Augmented Netrunner");
    expect(generated.characterClass).toBe("Berserker Juggernaut");
    expect(generated.sheetStyle).toBe("Cyberpunk");
    expect(generated.characterName.length).toBeGreaterThan(2);
    expect(generated.overview.origin.length).toBeGreaterThan(8);
    expect(generated.overview.faction.length).toBeGreaterThan(8);
    const level = Number(generated.characterLevel);
    expect(level).toBeGreaterThanOrEqual(3);
    expect(level).toBeLessThanOrEqual(18);
    expect(generated.derivedStats.level).toBe(level);
    const strength = generated.stats.find((stat) => stat.key === "STR")?.value ?? 0;
    expect(strength).toBeGreaterThanOrEqual(18);
    const blob = flavorBlob(generated);
    const cyber = genreFlavorFor("Cyberpunk");
    expect(blob).toContain(cyber.currencyToken);
    expect(cyber.consumables.some((item) => blob.includes(item.toLowerCase()))).toBe(true);
    expect(cyber.marks.some((item) => blob.includes(item.toLowerCase()))).toBe(true);
    expect(blob).toContain(cyber.ageUnit);
    expect(blob).toContain(cyber.metaphorDomain.toLowerCase());
    for (const leak of ["imperial gold", "gold crown", "keg", "fermented", "fire-water", "tribal", "winters", "wilderness and sky"]) {
      expect(blob, leak).not.toContain(leak);
    }
    const band = bodyWeightBand({
      height: generated.physical.height,
      strength,
      raceMinLbs: 150,
      raceMaxLbs: 190,
    });
    const pounds = weightLbsFromLabel(generated.physical.weight);
    expect(pounds).not.toBeNull();
    expect(pounds ?? 0).toBeGreaterThanOrEqual(band.minLbs);
    expect(pounds ?? 0).toBeLessThanOrEqual(band.maxLbs);
    if ((pounds ?? 0) >= 190) {
      expect(generated.physical.build.toLowerCase()).toMatch(/juggernaut|heavy|chassis|massive/);
    }
    expect(generated.characterName.toLowerCase()).not.toMatch(/federov/);

    const bugSheet = toSheet(generated);
    bugSheet.physical.height = `6'1"`;
    bugSheet.physical.weight = "150 lbs";
    bugSheet.physical.build = "Athletic street frame with synthetic muscle grafts";
    const strStat = bugSheet.stats.find((stat) => stat.key === "STR");
    expect(strStat).toBeDefined();
    if (strStat) strStat.value = 19;
    const { sheet: fixed, repairs } = repairSheetConsistency(bugSheet);
    expect(repairs.some((note) => note.startsWith("physical.weight"))).toBe(true);
    expect(weightLbsFromLabel(fixed.physical.weight) ?? 0).toBeGreaterThanOrEqual(210);
    expect(fixed.physical.weight).not.toBe("150 lbs");
    expect(fixed.equipment.currency).toBe(generated.equipment.currency);
    expect(fixed.name).toBe(generated.characterName);
    expect(fixed.overview.classRole).toContain("Berserker");
    expect(fixed.overview.origin).toBe(generated.overview.origin);
    expect(fixed.overview.faction).toBe(generated.overview.faction);
    expect(fixed.player).toContain("Liacorian Bibori");
    expect(fixed.derivedStats.level).toBe(level);
    expect(fixed.stats.find((stat) => stat.key === "STR")?.value).toBe(19);
    expect(fixed.overview.race).toMatch(/Android/);
    expect(fixed.overview.age.toLowerCase()).toContain("cycles");
    expect(fixed.personality.speech.toLowerCase()).not.toContain("wilderness and sky");
  });

  it("keeps age units and body weight coherent with genre, height, and strength", () => {
    const ageUnits = CANONICAL_SHEET_STYLES.map((style) => {
      const flavor = genreFlavorFor(style);
      const label = flavor.formatAge(50).toLowerCase();
      expect(label, style).toContain(flavor.ageUnit);
      expect(label, style).toMatch(/\b50\b/);
      return flavor.ageUnit;
    });
    expect(new Set(ageUnits).size).toBe(CANONICAL_SHEET_STYLES.length);
    expect(genreFlavorFor("High Fantasy").formatAge(50).toLowerCase()).toContain("winters");
    expect(genreFlavorFor("Cyberpunk").formatAge(50).toLowerCase()).toContain("cycles");
    expect(genreFlavorFor("Samurai Era").formatAge(50).toLowerCase()).not.toContain("winters");

    expect(bodyWeightBand({ height: "unknown", strength: 19, raceMinLbs: 150, raceMaxLbs: 190 })).toEqual({
      minLbs: 150,
      maxLbs: 190,
    });
    const juggernaut = bodyWeightBand({ height: `6'1"`, strength: 19, raceMinLbs: 150, raceMaxLbs: 190 });
    expect(juggernaut.minLbs).toBeGreaterThanOrEqual(210);
    expect(juggernaut.maxLbs).toBeGreaterThanOrEqual(juggernaut.minLbs);
    expect(describeBuildForMass("Athletic street frame with synthetic muscle grafts", 19, 240).toLowerCase()).toMatch(/juggernaut|heavy/);
    expect(describeBuildForMass("Tiny, hyper-agile with translucent wings", 8, 22)).toBe("Tiny, hyper-agile with translucent wings");
    expect(bodyWeightBand({ height: `2'0"`, strength: 8, raceMinLbs: 18, raceMaxLbs: 28 })).toEqual({ minLbs: 18, maxLbs: 28 });
    expect(bodyWeightBand({ height: `7'2"`, strength: 20, raceMinLbs: 400, raceMaxLbs: 600 }).minLbs).toBe(400);
    expect(() => generateFedorovInstantCharacter([], { raceName: "Not A Race" })).toThrow(/Unknown instant race lock/);
  });

  it("applies genre flavor on instant sheets and on other seeds without dropping canon anchors", () => {
    for (const seed of [3, 99]) {
      for (const style of CANONICAL_SHEET_STYLES) {
        const flavor = genreFlavorFor(style);
        const context = { sheetStyle: style, name: "Sample", characterClass: "Warden" };
        const currency = generateCategoryFallback("equipment.currency", context, seed).toLowerCase();
        const age = generateCategoryFallback("overview.age", context, seed).toLowerCase();
        const speech = generateCategoryFallback("personality.speech", context, seed).toLowerCase();
        expect(currency, `${style}@${seed}`).toContain(flavor.currencyToken);
        expect(age, `${style}@${seed}`).toContain(flavor.ageUnit);
        expect(speech, `${style}@${seed}`).toContain(flavor.metaphorDomain.toLowerCase());
        for (const term of flavor.forbidden) {
          expect(currency, `${style}@${seed} ${term}`).not.toContain(term);
          expect(age, `${style}@${seed} ${term}`).not.toContain(term);
        }
      }
    }

    const locks = [
      ["High Elf (Sun-Blessed)", "High Fantasy", "gold crown", "winters"],
      ["Aetherium Golem (Construct)", "Steampunk", "brass-note", "boiler-years"],
      ["Void-Touched Starfarer", "Cosmic Horror", "void-tithe", "orbits"],
      ["Human Hollowed", "Gothic Dark Fantasy", "grave-silver", "crypt-winters"],
    ] as const;
    for (const [raceName, style, token, ageUnit] of locks) {
      resetFedorovInstantHistory();
      const rolled = generateFedorovInstantCharacter([], { raceName });
      expect(rolled.sheetStyle).toBe(style);
      expect(rolled.equipment.currency.toLowerCase()).toContain(token);
      expect(rolled.overview.age.toLowerCase()).toContain(ageUnit);
      expect(rolled.overview.origin.length).toBeGreaterThan(8);
      expect(rolled.overview.faction.length).toBeGreaterThan(8);
      expect(rolled.stats).toHaveLength(6);
      expect(Number(rolled.characterLevel)).toBe(rolled.derivedStats.level);
      expect(rolled.characterName.toLowerCase()).not.toMatch(/federov/);
    }
  });
});
