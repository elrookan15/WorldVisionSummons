/**
 * Cross-section consistency engine.
 *
 * Jonathan's rule: sections work off one another. If lore says a frost
 * giant stands as tall as the mountains, height is ~60 ft, never 4'9".
 * Species/size/age/strength signals in lore, class, race, and physical
 * text derive a coherent body; validation flags contradictions and the
 * repair pass fixes them deterministically (no AI call, no randomness).
 */
import { bmiForStrength, describeBuildForMass, formatGenreAge } from "./genreFlavor";
import type { UiSheetData } from "./sheetMapper";

export interface ConsistencyIssue { severity: "error" | "warning"; field: string; message: string; }
export interface RepairResult { sheet: UiSheetData; repairs: string[]; }

interface SpeciesProfile {
  key: string; label: string; match: RegExp;
  heightFt: [number, number]; defaultHeight: string; defaultWeightLbs: number;
  strFloor?: number; conFloor?: number; dexCap?: number;
  minAge?: number; speed?: string; build: string;
}

// Order matters: most specific first.
const SPECIES: SpeciesProfile[] = [
  { key: "frost-giant", label: "Frost Giant", match: /\bfrost giant\b/i, heightFt: [18, 80], defaultHeight: "21 ft", defaultWeightLbs: 14000, strFloor: 24, conFloor: 22, dexCap: 12, minAge: 80, speed: "40 ft", build: "Colossal, mountain-broad frame layered in rime and muscle" },
  { key: "giant", label: "Giant", match: /\b(giant|titan|colossus)\b/i, heightFt: [12, 80], defaultHeight: "16 ft", defaultWeightLbs: 6000, strFloor: 23, conFloor: 21, dexCap: 12, minAge: 60, speed: "40 ft", build: "Towering, broad-shouldered frame of immense mass" },
  { key: "dragon", label: "Dragon", match: /\b(dragon|wyrm|drake)\b/i, heightFt: [15, 120], defaultHeight: "45 ft long, 18 ft at the shoulder", defaultWeightLbs: 30000, strFloor: 26, conFloor: 24, minAge: 100, speed: "40 ft, fly 80 ft", build: "Vast serpentine frame, cathedral-scale wings and armored hide" },
  { key: "werewolf", label: "Werewolf", match: /\b(werewolf|lycanthrope)\b/i, heightFt: [5.5, 8.5], defaultHeight: "6 ft 8 in (shifted)", defaultWeightLbs: 260, strFloor: 18, conFloor: 17, speed: "40 ft", build: "Lean human frame that bulks into predatory muscle when shifted" },
  { key: "vampire", label: "Vampire", match: /\b(vampire|overlord of the night)\b/i, heightFt: [5, 7.5], defaultHeight: "6 ft 1 in", defaultWeightLbs: 175, strFloor: 16, conFloor: 16, minAge: 80, speed: "35 ft", build: "Elegant, unnaturally still frame with predatory poise" },
  { key: "dwarf", label: "Dwarf", match: /\b(dwarf|dwarven)\b/i, heightFt: [3.8, 5.4], defaultHeight: "4 ft 6 in", defaultWeightLbs: 190, strFloor: 15, conFloor: 16, minAge: 30, speed: "25 ft", build: "Short, dense, barrel-chested frame built like a siege engine" },
  { key: "halfling", label: "Halfling", match: /\bhalfling\b/i, heightFt: [2.6, 3.9], defaultHeight: "3 ft 2 in", defaultWeightLbs: 45, dexCap: undefined, speed: "25 ft", build: "Small, nimble frame with quick hands and quicker feet" },
  { key: "gnome", label: "Gnome", match: /\bgnome\b/i, heightFt: [2.8, 4.2], defaultHeight: "3 ft 5 in", defaultWeightLbs: 55, speed: "25 ft", build: "Small, wiry frame crackling with restless energy" },
  { key: "orc", label: "Orc", match: /\b(orc|orcish|half-orc)\b/i, heightFt: [5.8, 7.8], defaultHeight: "6 ft 5 in", defaultWeightLbs: 280, strFloor: 16, conFloor: 15, speed: "30 ft", build: "Massive, heavy-muscled frame with a forward hunter's posture" },
  { key: "elf", label: "Elf", match: /\b(elf|elven|half-elf)\b/i, heightFt: [5, 6.8], defaultHeight: "5 ft 10 in", defaultWeightLbs: 140, minAge: 60, speed: "35 ft", build: "Tall, slender frame with dancer's balance" },
  { key: "tiefling", label: "Tiefling", match: /\btiefling\b/i, heightFt: [5, 7], defaultHeight: "5 ft 11 in", defaultWeightLbs: 170, speed: "30 ft", build: "Lean infernal frame, horns and tail carried with defiance" },
  { key: "android", label: "Android", match: /\b(android|synthetic|automaton)\b/i, heightFt: [4.5, 8], defaultHeight: "6 ft 0 in", defaultWeightLbs: 320, strFloor: 16, conFloor: 16, speed: "30 ft", build: "Precision-built chassis of alloy and ceramic plating" },
  { key: "human", label: "Human", match: /\bhuman\b/i, heightFt: [4.6, 6.9], defaultHeight: "5 ft 9 in", defaultWeightLbs: 165, speed: "30 ft", build: "Athletic, road-hardened human frame" },
];

const MOUNTAIN_TALL = /\b(tall as (?:the )?mountains?|mountain[- ](?:tall|sized|high)|towers? over (?:the )?(?:mountains?|village|castle|trees?)|cathedral[- ](?:sized|scale)|vast as a cathedral)\b/i;
const ANCIENT = /\b(ancient|centuries|millennia|thousand years|older than (?:the )?(?:kingdom|mountains?|empire)|since before recorded)\b/i;

export function parseHeightFt(text: string): number | null {
  const t = (text || "").toLowerCase();
  const ftIn = t.match(/(\d+(?:\.\d+)?)\s*(?:ft|feet|')\s*(\d+(?:\.\d+)?)?\s*(?:in|")?/);
  if (ftIn) return parseFloat(ftIn[1]) + (ftIn[2] ? parseFloat(ftIn[2]) / 12 : 0);
  const bare = t.match(/(\d+(?:\.\d+)?)/);
  return bare ? parseFloat(bare[1]) : null;
}
export function parseWeightLbs(text: string): number | null {
  const m = (text || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(tons?|lbs?|pounds?|kg)?/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (/ton/i.test(m[2] || "")) return n * 2000;
  if (/kg/i.test(m[2] || "")) return n * 2.205;
  return n;
}
function sheetText(sheet: UiSheetData): string {
  return [sheet.name, sheet.title, sheet.overview.race, sheet.overview.classRole,
    sheet.lore.backstory, sheet.lore.childhood, sheet.lore.formative, sheet.lore.world,
    sheet.physical.build, sheet.magic].join(" ");
}
export function detectSpecies(sheet: UiSheetData): SpeciesProfile | null {
  const text = sheetText(sheet);
  return SPECIES.find((s) => s.match.test(text)) ?? null;
}
function stat(sheet: UiSheetData, key: string) { return sheet.stats.find((s) => s.key === key); }

export function validateSheetConsistency(sheet: UiSheetData): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];
  const text = sheetText(sheet);
  const species = detectSpecies(sheet);
  const heightFt = parseHeightFt(sheet.physical.height);
  const weight = parseWeightLbs(sheet.physical.weight);
  if (MOUNTAIN_TALL.test(text) && (heightFt === null || heightFt < 30))
    issues.push({ severity: "error", field: "physical.height", message: `Lore says mountain-tall but height is "${sheet.physical.height}"` });
  if (species) {
    if (!species.match.test(sheet.overview.race))
      issues.push({ severity: "error", field: "overview.race", message: `Lore/class indicate ${species.label} but race is "${sheet.overview.race}"` });
    if (heightFt !== null && !MOUNTAIN_TALL.test(text) && (heightFt < species.heightFt[0] || heightFt > species.heightFt[1]))
      issues.push({ severity: "error", field: "physical.height", message: `${species.label} height ${heightFt}ft outside ${species.heightFt[0]}-${species.heightFt[1]}ft` });
    if (weight !== null && species.defaultWeightLbs >= 1000 && weight < species.defaultWeightLbs / 4)
      issues.push({ severity: "error", field: "physical.weight", message: `${species.label} weight ${weight}lbs implausibly light` });
    const str = stat(sheet, "STR")?.value ?? 0;
    if (species.strFloor && str < species.strFloor)
      issues.push({ severity: "error", field: "stats.STR", message: `${species.label} STR ${str} below floor ${species.strFloor}` });
    const age = parseInt(sheet.overview.age);
    if (species.minAge && Number.isFinite(age) && age < species.minAge && ANCIENT.test(text))
      issues.push({ severity: "error", field: "overview.age", message: `Ancient ${species.label} aged only ${age}` });
  }
  if (sheet.derivedStats.hpMax <= 0) issues.push({ severity: "error", field: "derivedStats.hpMax", message: "HP max must be positive" });
  if (sheet.derivedStats.hpCurrent > sheet.derivedStats.hpMax)
    issues.push({ severity: "warning", field: "derivedStats.hpCurrent", message: "HP current exceeds max" });
  const level = sheet.derivedStats.level;
  if (!sheet.overview.level.includes(String(level)))
    issues.push({ severity: "warning", field: "overview.level", message: `Overview level "${sheet.overview.level}" != derived level ${level}` });
  return issues;
}

export function repairSheetConsistency(input: UiSheetData): RepairResult {
  const sheet = structuredClone(input);
  const repairs: string[] = [];
  const text = sheetText(sheet);
  const species = detectSpecies(sheet);
  const mountain = MOUNTAIN_TALL.test(text);
  const set = (field: string, apply: () => void, note: string) => { apply(); repairs.push(`${field}: ${note}`); };

  if (species && !species.match.test(sheet.overview.race))
    set("overview.race", () => { sheet.overview.race = species.label; }, `race aligned to ${species.label} from lore/class`);

  if (mountain) {
    const h = parseHeightFt(sheet.physical.height);
    if (h === null || h < 30)
      set("physical.height", () => { sheet.physical.height = "60 ft"; }, "mountain-tall lore derives 60 ft height");
    const w = parseWeightLbs(sheet.physical.weight);
    if (w === null || w < 20000)
      set("physical.weight", () => { sheet.physical.weight = "48,000 lbs"; }, "mountain-scale mass");
    if (species) set("physical.build", () => { sheet.physical.build = species.build; }, "build aligned to species");
  } else if (species) {
    const h = parseHeightFt(sheet.physical.height);
    if (h === null || h < species.heightFt[0] || h > species.heightFt[1])
      set("physical.height", () => { sheet.physical.height = species.defaultHeight; }, `${species.label} height range`);
    const w = parseWeightLbs(sheet.physical.weight);
    if (w === null || (species.defaultWeightLbs >= 1000 && w < species.defaultWeightLbs / 4) || (species.defaultWeightLbs < 100 && w > 400))
      set("physical.weight", () => { sheet.physical.weight = `${species.defaultWeightLbs.toLocaleString()} lbs`; }, `${species.label} mass`);
    if (!sheet.physical.build.toLowerCase().includes(species.key.split("-")[0]))
      set("physical.build", () => { sheet.physical.build = species.build; }, "build aligned to species");
    if (species.speed && !/\d+\s*ft/.test(sheet.derivedStats.speed))
      set("derivedStats.speed", () => { sheet.derivedStats.speed = species.speed!; }, "species movement");
  }

  if (species) {
    const floors: Array<[string, number | undefined]> = [["STR", species.strFloor], ["CON", species.conFloor]];
    for (const [key, floor] of floors) {
      const s = stat(sheet, key);
      if (s && floor && s.value < floor)
        set(`stats.${key}`, () => { s.value = floor; s.desc = `${s.desc} ${species.label} physiology sets this floor; lore and body agree.`; }, `${key} raised to species floor ${floor}`);
    }
    const dex = stat(sheet, "DEX");
    if (dex && species.dexCap && dex.value > species.dexCap && mountain)
      set("stats.DEX", () => { dex.value = species.dexCap!; }, "mountain-scale mass caps dexterity");
    const age = parseInt(sheet.overview.age);
    if (species.minAge && ANCIENT.test(text) && (!Number.isFinite(age) || age < species.minAge))
      set("overview.age", () => { sheet.overview.age = formatGenreAge(sheet.sheet_style, Math.max(species.minAge! * 3, 300)); }, "ancient lore derives age in the sheet genre's unit");
  }

  // Human-scale STR that outgrows a too-light listed weight. Giants and chassis
  // masses are handled above; this pass only raises, and only for STR >= 16.
  const strNow = stat(sheet, "STR")?.value ?? 10;
  const heightNow = parseHeightFt(sheet.physical.height);
  const weightNow = parseWeightLbs(sheet.physical.weight);
  const giantMass = mountain || Boolean(species && species.defaultWeightLbs >= 1000);
  if (!giantMass && heightNow !== null && heightNow >= 4.5 && heightNow <= 8 && strNow >= 16 && weightNow !== null) {
    const inches = Math.round(heightNow * 12);
    const target = Math.round((inches * inches * bmiForStrength(strNow)) / 703);
    const floor = Math.round(target * 0.92);
    if (weightNow < floor) {
      set("physical.weight", () => { sheet.physical.weight = `${target} lbs`; }, `mass raised to ${target} lbs for STR ${strNow}`);
      const nextBuild = describeBuildForMass(sheet.physical.build, strNow, target);
      if (nextBuild !== sheet.physical.build)
        set("physical.build", () => { sheet.physical.build = nextBuild; }, "build notes the mass required by strength");
    }
  }

  // Derived coherence: HP scales with level + CON; level labels agree.
  const con = stat(sheet, "CON")?.value ?? 10;
  const level = Math.max(1, sheet.derivedStats.level || parseInt(sheet.overview.level) || 1);
  const hpFloor = 10 + level * Math.max(4, Math.floor((con - 10) / 2) + 5);
  if (sheet.derivedStats.hpMax < hpFloor)
    set("derivedStats.hpMax", () => { sheet.derivedStats.hpMax = hpFloor; sheet.derivedStats.hpCurrent = hpFloor; }, "HP derived from level + CON");
  if (sheet.derivedStats.hpCurrent > sheet.derivedStats.hpMax)
    set("derivedStats.hpCurrent", () => { sheet.derivedStats.hpCurrent = sheet.derivedStats.hpMax; }, "HP current clamped to max");
  if (!sheet.overview.level.includes(String(level)))
    set("overview.level", () => { sheet.overview.level = `Level ${level}`; sheet.derivedStats.level = level; }, "level labels agree");
  return { sheet, repairs };
}
