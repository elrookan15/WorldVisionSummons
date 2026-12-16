import { describe, expect, it } from "vitest";
import { buildProposalSheet } from "../lib/proposalSheet";
import { repairSheetConsistency, validateSheetConsistency } from "../lib/sheetConsistency";
import { LIACORIAN_PERSONAS, buildPersonaChatInstruction, getPersonaById } from "../lib/liacorianPersonas";
import { buildQuickPresetSheet } from "../lib/quickPreset";

const frostGiant = {
  name: "Hrimnir", classRole: "Frost Giant Jarl", style: "High Fantasy",
  lore: "Hrimnir is a frost giant who stands as tall as the mountains, ancient beyond centuries, feared by every village below the pass.",
  inventory: "Mountain-forged maul, rime-iron torc, mammoth-hide cloak",
};

describe("Liacorian rename", () => {
  it("no persona is Federov; ids preserved", () => {
    expect(LIACORIAN_PERSONAS).toHaveLength(15);
    for (const p of LIACORIAN_PERSONAS) {
      expect(`${p.name} ${p.systemInstruction}`).not.toMatch(/federov/i);
      expect(p.name).toMatch(/Bibori/);
    }
    expect(getPersonaById("cyber-fixer").name).toContain("Bibori");
    const ins = buildPersonaChatInstruction({ persona: LIACORIAN_PERSONAS[0], sheetStyle: "High Fantasy", charName: "Hrimnir", charClass: "Jarl", level: "9", lore: "x", inventory: "y", currentSeed: 1 });
    expect(ins).toContain("LIACORIAN BIBORI");
    expect(ins).not.toMatch(/federov/i);
  });
});

describe("proposal populates full sheet", () => {
  it("every section filled, anchored, portrait-independent", () => {
    const sheet = buildProposalSheet(frostGiant);
    const blanks: string[] = [];
    const walk = (v: unknown, at: string) => {
      if (typeof v === "string" && !v.trim()) blanks.push(at);
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
      else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => walk(x, `${at}.${k}`));
    };
    walk(sheet, "sheet");
    expect(blanks).toEqual([]);
    expect(sheet.name).toBe("Hrimnir");
    expect(sheet.player).toContain("Liacorian Bibori");
    expect(sheet.lore.backstory).toContain("tall as the mountains");
    expect(sheet.equipment.items).toContain("Mountain-forged maul");
    expect(sheet.abilities.length).toBeGreaterThanOrEqual(3);
  });
});

describe("cross-section consistency", () => {
  it("frost giant tall as mountains => ~60ft, huge weight/STR, ancient age", () => {
    const sheet = buildProposalSheet(frostGiant);
    expect(sheet.overview.race).toMatch(/frost giant/i);
    expect(sheet.physical.height).toMatch(/60\s*(ft|feet|')/i);
    expect(sheet.physical.height).not.toMatch(/4\s*(ft|')\s*9/);
    expect(parseInt(sheet.physical.weight.replace(/[^\d]/g, ""))).toBeGreaterThan(5000);
    expect(sheet.stats.find((s) => s.key === "STR")!.value).toBeGreaterThanOrEqual(24);
    expect(sheet.stats.find((s) => s.key === "CON")!.value).toBeGreaterThanOrEqual(22);
    expect(parseInt(sheet.overview.age)).toBeGreaterThanOrEqual(300);
    expect(validateSheetConsistency(sheet).filter((i) => i.severity === "error")).toEqual([]);
  });

  it("repairs a contradictory sheet (giant lore, halfling body)", () => {
    const base = buildQuickPresetSheet({ name: "X", style: "High Fantasy", category: "Test", charName: "Hrimnir", charClass: "Frost Giant Jarl", lore: frostGiant.lore, items: frostGiant.inventory });
    const broken = structuredClone(base);
    broken.physical.height = "4 ft 9 in"; broken.physical.weight = "82 lbs";
    broken.overview.race = "Halfling"; broken.overview.age = "19 years";
    broken.stats = broken.stats.map((s) => s.key === "STR" ? { ...s, value: 8 } : s);
    expect(validateSheetConsistency(broken).some((i) => i.severity === "error")).toBe(true);
    const { sheet, repairs } = repairSheetConsistency(broken);
    expect(repairs.length).toBeGreaterThan(0);
    expect(sheet.physical.height).toMatch(/60/);
    expect(validateSheetConsistency(sheet).filter((i) => i.severity === "error")).toEqual([]);
  });

  it("dwarf pirate/mage stays short and sturdy, dragon is huge", () => {
    const dwarf = buildProposalSheet({ name: "Jontom", classRole: "Dwarf Pirate/Mage", style: "Steampunk", lore: "Jontom is a dwarf pirate mage exiled for enchanting the clan anvil.", inventory: "Rune pistol, brass compass" });
    const ft = parseFloat(dwarf.physical.height);
    expect(ft).toBeGreaterThanOrEqual(4); expect(ft).toBeLessThan(5.5);
    expect(dwarf.overview.race).toMatch(/dwarf/i);
    const dragon = buildProposalSheet({ name: "Aulgoreen", classRole: "Ancient Dragon", style: "High Fantasy", lore: "Aulgoreen is an ancient dragon, vast as a cathedral, hoarding moments.", inventory: "Bottled first snow" });
    expect(parseFloat(dragon.physical.height)).toBeGreaterThanOrEqual(40);
    expect(dragon.stats.find((s) => s.key === "STR")!.value).toBeGreaterThanOrEqual(26);
  });

  it("fresh ordinary character makes sense end to end", () => {
    const sheet = buildProposalSheet({ name: "Mara Voss", classRole: "Thornwood Warden", style: "High Fantasy", lore: "Mara Voss is a human warden of the drowned orchard of Bellmere, sworn to the Bellmere Wardens.", inventory: "Thornwood bow, orchard lantern, wardens seal" });
    expect(sheet.overview.race).toMatch(/human/i);
    const ft = parseFloat(sheet.physical.height);
    expect(ft).toBeGreaterThanOrEqual(5); expect(ft).toBeLessThan(7);
    expect(validateSheetConsistency(sheet).filter((i) => i.severity === "error")).toEqual([]);
    expect(sheet.derivedStats.hpMax).toBeGreaterThan(0);
    expect(sheet.derivedStats.level).toBeGreaterThanOrEqual(1);
  });
});
