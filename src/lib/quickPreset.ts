/**
 * Quick Presets Library expansion.
 *
 * Jonathan's rule: selecting a quick preset populates ALL sections with
 * that preset character's information in their respective categories —
 * never a partial fill that leaves the previous character's sheet behind.
 * Deterministic per preset (same preset, same sheet) and anchored to the
 * preset's own name, class, lore, items, style, and category; the detailed
 * category fallback supplies the categories the preset card itself does
 * not carry. The portrait is NOT generated here: selection leaves the
 * image blank until Summon / Generate Sheet is chosen.
 */
import type { SheetPreset } from "../types";
import { generateCategoryFallback, type AutofillContext } from "./categoryAutofill";
import type { UiSheetData } from "./sheetMapper";
import { canonicalizeSheetStyle } from "./themeMap";
import { repairSheetConsistency } from "./sheetConsistency";

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildQuickPresetSheet(preset: SheetPreset): UiSheetData {
  const style = canonicalizeSheetStyle(preset.style);
  const baseSeed = hashSeed(`${preset.name}|${preset.charName}|${preset.charClass}|${style}`);
  const context: AutofillContext = {
    name: preset.charName,
    characterClass: preset.charClass,
    sheetStyle: style,
    lore: preset.lore,
  };
  const fill = (id: string, salt = 0) =>
    generateCategoryFallback(id, context, baseSeed + hashSeed(id) + salt * 7919);

  const items = preset.items.split(",").map((s) => s.trim()).filter(Boolean);
  const itemAt = (i: number, fallback: string) => items[i] ?? fallback;
  const level = Number(fill("summon.level")) || 8;
  const epithet = preset.name.split(/[—-]/).slice(1).join("-").trim();

  const statDefs: Array<[string, string]> = [
    ["STR", "Strength"], ["DEX", "Dexterity"], ["CON", "Constitution"],
    ["INT", "Intelligence"], ["WIS", "Wisdom"], ["CHA", "Charisma"],
  ];

  return repairSheetConsistency({
    name: preset.charName,
    title: epithet ? `${epithet} • ${preset.charClass}` : `${preset.charClass} of ${preset.category}`,
    player: "Quick Preset Library",
    sheet_style: style,
    overview: {
      race: fill("overview.race"),
      age: fill("overview.age"),
      gender: fill("overview.gender"),
      alignment: fill("overview.alignment"),
      classRole: preset.charClass,
      level: `Level ${level}`,
      origin: fill("overview.origin"),
      faction: fill("overview.faction"),
    },
    physical: {
      height: fill("physical.height"),
      weight: fill("physical.weight"),
      build: fill("physical.build"),
      eyes: fill("physical.eyes"),
      hair: fill("physical.hair"),
      skin: fill("physical.skin"),
      marks: fill("physical.marks"),
      scars: fill("physical.scars"),
      clothing: `${fill("physical.clothing")} Signature gear in view: ${items.slice(0, 2).join(", ") || preset.charClass}.`,
      voice: fill("physical.voice"),
      posture: fill("physical.posture"),
    },
    lore: {
      // The preset's own lore leads; expansion follows, never replaces it.
      backstory: `${preset.lore} ${fill("lore.backstory")}`,
      childhood: fill("lore.childhood"),
      formative: fill("lore.formative"),
      motivations: fill("lore.motivations"),
      secrets: fill("lore.secrets"),
      world: `${fill("lore.world")} Filed under ${preset.category} in the ${style} codex.`,
    },
    abilities: [0, 1, 2].map((i) => ({
      name: fill("abilities.name", i + 1),
      desc: fill("abilities.desc", i + 1),
      type: fill("abilities.type", i + 1),
      cooldown: fill("abilities.cooldown", i + 1),
      cost: fill("abilities.cost", i + 1),
    })),
    weaknesses: fill("weaknesses"),
    skills: [0, 1, 2, 3, 4].map((i) => ({
      name: fill("skills.name", i + 1),
      value: 45 + ((baseSeed >> (i * 3)) % 50),
    })),
    magic: fill("magic"),
    equipment: {
      primaryWeapon: `${itemAt(0, fill("equipment.primaryWeapon"))} — ${fill("equipment.primaryWeapon")}`,
      secondaryFocus: `${itemAt(1, fill("equipment.secondaryFocus"))} — ${fill("equipment.secondaryFocus")}`,
      armor: `${itemAt(2, fill("equipment.armor"))} — ${fill("equipment.armor")}`,
      utilityTools: `${itemAt(3, fill("equipment.utilityTools"))} — ${fill("equipment.utilityTools")}`,
      consumables: fill("equipment.consumables"),
      relics: fill("equipment.relics"),
      currency: fill("equipment.currency"),
      weapons: itemAt(0, fill("equipment.primaryWeapon")),
      items: `${preset.items} — the complete traveling kit of ${preset.charName}, packed in practiced order.`,
    },
    signatureAttributes: {
      reputation: fill("signatureAttributes.reputation"),
      vice: fill("signatureAttributes.vice"),
      virtue: fill("signatureAttributes.virtue"),
      fear: fill("signatureAttributes.fear"),
      obsession: fill("signatureAttributes.obsession"),
      tell: fill("signatureAttributes.tell"),
      loyalty: fill("signatureAttributes.loyalty"),
      blindSpot: fill("signatureAttributes.blindSpot"),
      survivalInstinct: fill("signatureAttributes.survivalInstinct"),
      legacyFear: fill("signatureAttributes.legacyFear"),
    },
    derivedStats: {
      hpCurrent: 24 + level * 6,
      hpMax: 24 + level * 6,
      ac: 12 + (baseSeed % 7),
      initiative: fill("derivedStats.initiative"),
      speed: fill("derivedStats.speed"),
      level,
      resourceName: fill("derivedStats.resourceName"),
      resourceCurrent: 3 + (baseSeed % 5),
      resourceMax: 3 + (baseSeed % 5),
      passives: fill("derivedStats.passives").split("\n").map((s) => s.trim()).filter(Boolean),
    },
    personality: {
      traits: fill("personality.traits"),
      ideals: fill("personality.ideals"),
      flaws: fill("personality.flaws"),
      fears: fill("personality.fears"),
      mannerisms: fill("personality.mannerisms"),
      speech: fill("personality.speech"),
    },
    relationships: {
      allies: fill("relationships.allies"),
      enemies: fill("relationships.enemies"),
      mentors: fill("relationships.mentors"),
      family: fill("relationships.family"),
    },
    stats: statDefs.map(([key, label], i) => ({
      key,
      label,
      value: 9 + ((baseSeed >> (i * 4)) % 11),
      desc: fill("stats.desc", i + 1),
    })),
  }).sheet;
}
