import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AUTOFILL_CATEGORIES,
  autofillCategoryById,
  generateCategoryFallback,
} from "../lib/categoryAutofill";
import { generateFedorovInstantCharacter, resetFedorovInstantHistory } from "../lib/fedorovInstantGenerator";

const context = {
  name: "Mara Voss",
  characterClass: "Thornwood Warden",
  sheetStyle: "High Fantasy",
  lore: "Mara guards a drowned orchard where the trees remember every oath.",
  origin: "the drowned orchard of Bellmere",
  faction: "the Bellmere Wardens",
  race: "Half-Elf",
  level: "7",
};

describe("category autofill", () => {
  it("registers every summon and dossier text category", () => {
    const ids = new Set(AUTOFILL_CATEGORIES.map((c) => c.id));
    for (const id of [
      "summon.name","summon.class","summon.level","summon.lore","summon.inventory","summon.style",
      "name","title","player",
      "overview.race","overview.age","overview.gender","overview.alignment","overview.classRole","overview.level","overview.origin","overview.faction",
      "physical.height","physical.weight","physical.build","physical.eyes","physical.hair","physical.skin","physical.marks","physical.scars","physical.clothing","physical.voice","physical.posture",
      "lore.backstory","lore.childhood","lore.formative","lore.motivations","lore.secrets","lore.world",
      "abilities.name","abilities.desc","abilities.type","abilities.cooldown","abilities.cost",
      "skills.name","magic","weaknesses",
      "equipment.primaryWeapon","equipment.secondaryFocus","equipment.armor","equipment.utilityTools","equipment.consumables","equipment.relics","equipment.currency",
      "signatureAttributes.reputation","signatureAttributes.vice","signatureAttributes.virtue","signatureAttributes.fear","signatureAttributes.obsession","signatureAttributes.tell","signatureAttributes.loyalty","signatureAttributes.blindSpot","signatureAttributes.survivalInstinct","signatureAttributes.legacyFear",
      "personality.traits","personality.ideals","personality.flaws","personality.fears","personality.mannerisms","personality.speech",
      "relationships.allies","relationships.enemies","relationships.mentors","relationships.family",
      "derivedStats.resourceName","derivedStats.initiative","derivedStats.speed","derivedStats.passives","stats.desc",
    ]) expect(ids.has(id), id).toBe(true);
    expect(autofillCategoryById("lore.secrets")?.label).toBe("Secrets");
    expect(autofillCategoryById("nope")).toBeUndefined();
  });

  it("fallback is detailed, contextual, and selective for secrets/motivations", () => {
    for (const id of ["lore.secrets", "lore.motivations", "lore.backstory", "relationships.enemies", "personality.flaws"]) {
      const value = generateCategoryFallback(id, context, 42);
      expect(value.length, id).toBeGreaterThan(180);
      expect(value).toContain("Mara Voss");
    }
    expect(generateCategoryFallback("summon.level", context, 42)).toMatch(/^\d+$/);
    expect(() => generateCategoryFallback("unknown", context, 1)).toThrow(/Unknown autofill category/);
  });

  it("instant summon fills every category with detailed narrative text", () => {
    resetFedorovInstantHistory();
    const g = generateFedorovInstantCharacter();
    const strings: string[] = [];
    const collect = (v: unknown) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(collect);
      else if (v && typeof v === "object") Object.values(v).forEach(collect);
    };
    collect(g);
    expect(strings.length).toBeGreaterThan(70);
    expect(strings.every((s) => s.trim().length > 0)).toBe(true);
    for (const value of [
      g.characterLore, g.lore.backstory, g.lore.childhood, g.lore.formative,
      g.lore.motivations, g.lore.secrets, g.lore.world, g.weaknesses, g.magic,
      ...Object.values(g.personality), ...Object.values(g.relationships),
      ...Object.values(g.signatureAttributes),
      ...g.abilities.map((a) => a.desc),
      ...g.stats.map((s) => s.desc),
    ]) expect(value.length).toBeGreaterThan(110);
    for (const value of Object.values(g.equipment)) expect(value.length).toBeGreaterThan(25);
    for (const value of Object.values(g.physical)) expect(value.trim().length).toBeGreaterThan(3);
    expect(g.derivedStats.passives.every((p) => p.length > 40)).toBe(true);
  });

  it("wires an explicit auto-fill button into manual creation and endpoint", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    const server = await readFile(path.resolve("server.ts"), "utf8");
    expect(app).toContain("function AutoFillButton");
    expect(app).toContain('aria-label={`Auto-fill ${label}`}');
    expect(app).toContain("/api/autofill-category");
    expect(app).toContain('categoryId="lore.secrets"');
    expect(app).toContain('categoryId="lore.motivations"');
    expect(app).toContain("categoryId={`overview.${key}`}");
    expect(app).toContain("categoryId={`equipment.${item.k}`}");
    expect(server).toContain('app.post("/api/autofill-category"');
    expect(server).toContain("autofillCategoryById");
  });
});
