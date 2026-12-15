import { CharacterSheetData } from "../types";
import { canonicalizeSheetStyle } from "./themeMap";
import type { ArchivistNotes } from "./liacorian";

export type UiSheetData = {
  name: string;
  title: string;
  player: string;
  sheet_style: string;
  overview: {
    race: string;
    age: string;
    gender: string;
    alignment: string;
    classRole: string;
    level: string;
    origin: string;
    faction: string;
  };
  physical: {
    height: string;
    weight: string;
    build: string;
    eyes: string;
    hair: string;
    skin: string;
    marks: string;
    scars: string;
    clothing: string;
    voice: string;
    posture: string;
  };
  signatureAttributes: {
    reputation: string;
    vice: string;
    virtue: string;
    fear: string;
    obsession: string;
    tell: string;
    loyalty: string;
    blindSpot: string;
    survivalInstinct: string;
    legacyFear: string;
  };
  derivedStats: {
    hpCurrent: number;
    hpMax: number;
    ac: number;
    initiative: string;
    speed: string;
    level: number;
    resourceName: string;
    resourceCurrent: number;
    resourceMax: number;
    passives: string[];
  };
  lore: {
    backstory: string;
    childhood: string;
    formative: string;
    motivations: string;
    secrets: string;
    world: string;
  };
  abilities: Array<{ name: string; desc: string; cooldown: string; cost: string; type: string }>;
  weaknesses: string;
  skills: Array<{ name: string; value: number }>;
  magic: string;
  equipment: {
    primaryWeapon: string;
    secondaryFocus: string;
    armor: string;
    utilityTools: string;
    consumables: string;
    relics: string;
    currency: string;
    weapons: string;
    items: string;
  };
  personality: {
    traits: string;
    ideals: string;
    flaws: string;
    fears: string;
    mannerisms: string;
    speech: string;
  };
  relationships: {
    allies: string;
    enemies: string;
    mentors: string;
    family: string;
  };
  stats: Array<{ key: string; label: string; value: number; desc: string }>;
  /** Liacorian margin notes — optional, backward-compatible. */
  archivistNotes?: ArchivistNotes;
};

function splitInventory(raw?: string): string[] {
  return (raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const PLACEHOLDER_VALUES = new Set([
  "generated entity",
  "timeless",
  "various",
  "inferred from lore",
  "coordinated with style",
  "weathered",
  "battle-tested",
  "resonant",
  "ready for combat",
  "unknown",
  "unspecified",
  "n/a",
]);

function cleanGeneratedValue(value: string | undefined): string {
  const cleaned = value?.trim() ?? "";
  return PLACEHOLDER_VALUES.has(cleaned.toLowerCase()) ? "" : cleaned;
}

function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function raceFromLore(lore: string, characterClass: string): string {
  const text = `${characterClass} ${lore}`;
  const races: Array<[RegExp, string]> = [
    [/\b(?:half[- ]elf|half[- ]elven)\b/i, "Half-Elf"],
    [/\b(?:elf|elven)\b/i, "Elf"],
    [/\b(?:dwarf|dwarven)\b/i, "Dwarf"],
    [/\b(?:halfling)\b/i, "Halfling"],
    [/\b(?:gnome|gnomish)\b/i, "Gnome"],
    [/\b(?:orc|orcish)\b/i, "Orc"],
    [/\b(?:tiefling)\b/i, "Tiefling"],
    [/\b(?:dragonborn)\b/i, "Dragonborn"],
    [/\b(?:human)\b/i, "Human"],
    [/\b(?:android|synthetic)\b/i, "Android"],
    [/\b(?:vampire)\b/i, "Vampire"],
    [/\b(?:werewolf|lycanthrope)\b/i, "Werewolf"],
  ];
  return races.find(([pattern]) => pattern.test(text))?.[1] ?? "";
}

function ageFromLore(lore: string): string {
  const match = lore.match(/\b(\d{1,4})\s*(?:years?\s+old|year[- ]old)\b/i);
  return match ? `${match[1]} years` : "";
}

function genderFromLore(lore: string, characterClass: string): string {
  const text = `${characterClass} ${lore}`;
  if (/\bnon[- ]?binary\b/i.test(text)) return "Nonbinary";
  if (/\b(?:female|woman|girl|she\/her)\b/i.test(text)) return "Female (she/her)";
  if (/\b(?:male|man|boy|he\/him)\b/i.test(text)) return "Male (he/him)";
  return "";
}

function eyesFromLore(lore: string): string {
  const match = lore.match(
    /\b((?:[a-z]+(?:-[a-z]+)?\s+){0,3}(?:glowing\s+|bright\s+|pale\s+|dark\s+|burning\s+)?eyes)\b/i
  );
  if (!match) return "";
  return titleCase(match[1].replace(/\s+eyes$/i, "").trim());
}

function hairFromLore(lore: string): string {
  const match = lore.match(
    /\b((?:long|short|dark|blonde|black|white|silver|red|brown|braided|curly|straight|shaved|golden|auburn)(?:\s+(?:long|short|dark|blonde|black|white|silver|red|brown|braided|curly|straight|shaved|golden|auburn)){0,3}\s+(?:braids|hair|mane|locks))\b/i
  );
  return match ? titleCase(match[1].trim()) : "";
}

export type ClassifiedEquipment = UiSheetData["equipment"];

const CURRENCY_PATTERN = /\b(?:coins?|coinage|currency|credits?|gold pieces?|silver pieces?|copper pieces?|money|ducats?|sovereigns?)\b/i;
const CONSUMABLE_PATTERN = /\b(?:potion|elixir|draught|tonic|antidote|rations?|food|water|vial|ampoule|serum|poultice|bandages?|candles?|incense|oil flask|smelling salts?)\b/i;
const ARMOR_PATTERN = /\b(?:armor|armour|plate|cuirass|mail|chainmail|harness|mask|hood|cloak|robe|vest|chassis|helmet|helm|gauntlets?|greaves|boots|gloves|breastplate|pauldrons?|bracers?|exosuit|pressure suit)\b/i;
const SECONDARY_PATTERN = /\b(?:shield|grimoire|tome|spellbook|orb|focus|wand|holy symbol|instrument|banner|standard)\b/i;
const WEAPON_PATTERN = /\b(?:sword|blade|dagger|axe|hatchets?|reapers?|teeth|fang|fangs|spear|lance|bow|crossbow|hammer|maul|mace|sickle|staff|rifle|pistol|gun|whip|claws?|scythe|katana|weapon|needle|club|flail|trident|halberd|glaive|rapier|scimitar|blaster|cannon)\b/i;
const RELIC_PATTERN = /\b(?:relic|amulet|talisman|artifact|artefact|fragment|shard|crown|sigil|idol|heart|heirloom|phylactery)\b/i;
const UTILITY_PATTERN = /\b(?:compass|calipers?|kit|tools?|journal|maps?|rope|lantern|lockpicks?|whetstone|satchel|bag|pouch|key|goggles|spyglass|telescope|seal|stamp|device|scanner|tablet|communicator|multitool)\b/i;

/**
 * Classify inventory by what each item is, never by its position in the list.
 * Unknown items are preserved as utility gear instead of being relabeled as
 * consumables or relics.
 */
export function classifyInventoryItems(items: string[]): ClassifiedEquipment {
  const cleaned = items.map((item) => item.trim()).filter(Boolean);
  const weapons: string[] = [];
  const secondary: string[] = [];
  const armor: string[] = [];
  const utility: string[] = [];
  const consumables: string[] = [];
  const relics: string[] = [];
  const currency: string[] = [];

  for (const item of cleaned) {
    if (CURRENCY_PATTERN.test(item)) currency.push(item);
    else if (CONSUMABLE_PATTERN.test(item)) consumables.push(item);
    else if (ARMOR_PATTERN.test(item)) armor.push(item);
    else if (SECONDARY_PATTERN.test(item)) secondary.push(item);
    else if (WEAPON_PATTERN.test(item)) weapons.push(item);
    else if (RELIC_PATTERN.test(item)) relics.push(item);
    else if (UTILITY_PATTERN.test(item)) utility.push(item);
    else utility.push(item);
  }

  return {
    primaryWeapon: weapons[0] ?? "",
    secondaryFocus: secondary.join(", "),
    armor: armor.join(", "),
    utilityTools: utility.join(", "),
    consumables: consumables.join(", "),
    relics: relics.join(", "),
    currency: currency.join(", "),
    weapons: weapons.join(", "),
    items: cleaned.join(", "),
  };
}

function parseResource(currentMax?: string): { current: number; max: number } {
  const parts = String(currentMax || "20 / 20").split("/");
  const current = parseInt(String(parts[0]).trim(), 10);
  const max = parseInt(String(parts[1] ?? parts[0]).trim(), 10);
  return {
    current: Number.isFinite(current) ? current : 20,
    max: Number.isFinite(max) ? max : 20,
  };
}

export function mapGeneratedSheetToUi(
  data: CharacterSheetData,
  extras: {
    characterLevel: string | number;
    playerName?: string;
    sheetStyle: string;
  }
): UiSheetData {
  const style = canonicalizeSheetStyle(data.character_data?.sheet_style || extras.sheetStyle);
  const invArray = splitInventory(data.character_data?.inventory_items);
  const resource = parseResource(data.rpg_stats?.class_resource?.current_max);
  const levelNum = Number(extras.characterLevel) || data.rpg_stats?.derived_stats?.level || 5;
  const lore = data.character_data?.character_lore || "A summoned wanderer bound by an unfinished oath.";
  const hp = data.rpg_stats?.derived_stats?.hp || 75;
  const physical = data.character_data?.physical_attributes;
  const characterClass = data.character_data?.character_class || "Adventurer";

  return {
    name: data.character_data?.character_name || "Unnamed Summon",
    title: `${data.character_data?.character_class || "Adventurer"} • Tier ${levelNum}`,
    player: extras.playerName?.trim() ? "Summoned Hero" : "Autonomous Inference",
    sheet_style: style,
    overview: {
      race: cleanGeneratedValue(physical?.race) || raceFromLore(lore, characterClass),
      age: cleanGeneratedValue(physical?.age) || ageFromLore(lore),
      gender: cleanGeneratedValue(physical?.gender) || genderFromLore(lore, characterClass),
      alignment: data.rpg_stats?.alignment_or_faction || "Neutral",
      classRole: characterClass,
      level: `Level ${levelNum}`,
      origin: lore.length > 48 ? `${lore.slice(0, 48)}...` : lore,
      faction: data.rpg_stats?.alignment_or_faction || "None",
    },
    physical: {
      height: cleanGeneratedValue(physical?.height),
      weight: cleanGeneratedValue(physical?.weight),
      build: cleanGeneratedValue(physical?.build),
      eyes: cleanGeneratedValue(physical?.eyes) || eyesFromLore(lore),
      hair: cleanGeneratedValue(physical?.hair) || hairFromLore(lore),
      skin: cleanGeneratedValue(physical?.skin),
      marks: cleanGeneratedValue(physical?.distinguishing_feature),
      scars: cleanGeneratedValue(physical?.scars),
      clothing: cleanGeneratedValue(physical?.clothing),
      voice: cleanGeneratedValue(physical?.voice),
      posture: cleanGeneratedValue(physical?.posture),
    },
    signatureAttributes: {
      reputation: data.signature_attributes?.reputation || "The Unseen",
      vice: data.signature_attributes?.vice || "Gambling with fate",
      virtue: data.signature_attributes?.virtue || "Mercy to the defenseless",
      fear: data.signature_attributes?.fear || "Abyssal silence",
      obsession: data.signature_attributes?.obsession || "Collecting names",
      tell: data.signature_attributes?.tell || "Tapping fingers on scabbard",
      loyalty: data.signature_attributes?.loyalty || "Sworn vanguard oath",
      blindSpot: data.signature_attributes?.blind_spot || "Cannot perceive false allies",
      survivalInstinct: data.signature_attributes?.survival_instinct || "Feigning submission",
      legacyFear: data.signature_attributes?.legacy_fear || "Being forgotten in ash",
    },
    derivedStats: {
      hpCurrent: hp,
      hpMax: hp,
      ac: data.rpg_stats?.derived_stats?.ac || 15,
      initiative: data.rpg_stats?.derived_stats?.initiative || "+1",
      speed: data.rpg_stats?.derived_stats?.speed || "30 ft",
      level: levelNum,
      resourceName: data.rpg_stats?.class_resource?.resource_type || "Energy / Focus",
      resourceCurrent: resource.current,
      resourceMax: resource.max,
      passives: data.rpg_stats?.passive_skills || ["Core Specialty", "Combat Focus"],
    },
    lore: {
      backstory: lore,
      childhood: "Formative years in the frontier.",
      formative: "Awakened by destiny and trial.",
      motivations: data.signature_attributes?.obsession || "Seek truth and survival.",
      secrets: data.signature_attributes?.fear || "Fears the unseen void.",
      world: `Realm of ${style}`,
    },
    abilities: [
      { name: "Core Specialization", desc: data.rpg_stats?.passive_skills?.[0] || "Mastery of discipline", cooldown: "Active", cost: "Focus", type: "Primary" },
      { name: "Tactical Maneuver", desc: data.rpg_stats?.passive_skills?.[1] || "Defensive stance", cooldown: "Passive", cost: "None", type: "Passive" },
      { name: "Ultimate Resolve", desc: data.rpg_stats?.passive_skills?.[2] || "Unshakable oath", cooldown: "1/day", cost: "Willpower", type: "Ultimate" },
    ],
    weaknesses: `Vulnerable when isolated; bound by the laws of ${style}.`,
    skills: [
      { name: "Combat & Arms", value: 85 },
      { name: "Lore & Arcana", value: 78 },
      { name: "Stealth & Evasion", value: 70 },
      { name: "Willpower", value: 90 },
    ],
    magic: `Resonates with ${style} energies.`,
    equipment: classifyInventoryItems(invArray),
    personality: {
      traits: data.signature_attributes?.virtue || "Brave",
      ideals: data.signature_attributes?.loyalty || "Honor above all",
      flaws: data.signature_attributes?.vice || "Stubborn",
      fears: data.signature_attributes?.fear || "Darkness",
      mannerisms: data.signature_attributes?.tell || "Observant",
      speech: data.personal_quote?.text || "Determined.",
    },
    relationships: {
      allies: "Guild companions and loyal followers",
      enemies: "Rivals of the faction",
      mentors: "Ancient masters",
      family: "Lost to history",
    },
    stats: [
      { key: "STR", label: "Strength", value: data.rpg_stats?.core_attributes?.str || 14, desc: "Physical might" },
      { key: "DEX", label: "Dexterity", value: data.rpg_stats?.core_attributes?.dex || 14, desc: "Agility & reflexes" },
      { key: "CON", label: "Constitution", value: data.rpg_stats?.core_attributes?.con || 14, desc: "Vigor & health" },
      { key: "INT", label: "Intelligence", value: data.rpg_stats?.core_attributes?.int || 14, desc: "Reason & lore" },
      { key: "WIS", label: "Wisdom", value: data.rpg_stats?.core_attributes?.wis || 14, desc: "Perception & intuition" },
      { key: "CHA", label: "Charisma", value: data.rpg_stats?.core_attributes?.cha || 14, desc: "Presence & resolve" },
    ],
  };
}

export function portraitPromptContext(sheet: UiSheetData) {
  return {
    name: sheet.name,
    character_name: sheet.name,
    character_class: sheet.overview.classRole,
    character_lore: sheet.lore.backstory,
    sheet_style: sheet.sheet_style,
    inventory_items: sheet.equipment.items,
    physical: {
      height: sheet.physical.height,
      weight: sheet.physical.weight,
      build: sheet.physical.build,
      distinguishing_feature: sheet.physical.marks,
      marks: sheet.physical.marks,
      race: sheet.overview.race,
      age: sheet.overview.age,
      gender: sheet.overview.gender,
      eyes: sheet.physical.eyes,
      hair: sheet.physical.hair,
      skin: sheet.physical.skin,
      scars: sheet.physical.scars,
      clothing: sheet.physical.clothing,
      voice: sheet.physical.voice,
      posture: sheet.physical.posture,
    },
    overview: sheet.overview,
    lore: sheet.lore,
    equipment: sheet.equipment,
  };
}

export function clampResource(current: number, max: number, delta: number): number {
  const next = current + delta;
  return Math.max(0, Math.min(Math.max(0, max), next));
}

export function mergeImportedSheet(current: UiSheetData, imported: Record<string, any>): UiSheetData {
  const style = canonicalizeSheetStyle(imported.sheet_style || current.sheet_style);
  const importedStats = Array.isArray(imported.stats) ? imported.stats : [];
  const nextStats = current.stats.map((st) => {
    const match = importedStats.find(
      (s: any) => s?.key === st.key || String(s?.label || "").toUpperCase().includes(st.key)
    );
    return match ? { ...st, value: Number(match.value) || st.value } : st;
  });

  const inventory: string[] = Array.isArray(imported.inventory)
    ? imported.inventory.filter(Boolean)
    : [];

  return {
    ...current,
    name: imported.name || current.name,
    title: imported.title || current.title,
    sheet_style: style,
    overview: {
      ...current.overview,
      race: imported.overview?.race || imported.physical?.race || current.overview.race,
      age: imported.overview?.age || imported.physical?.age || current.overview.age,
      gender: imported.overview?.gender || imported.physical?.gender || current.overview.gender,
      classRole: imported.overview?.classRole || current.overview.classRole,
      alignment: imported.overview?.alignment || current.overview.alignment,
      level: String(imported.overview?.level || current.overview.level),
      faction: imported.overview?.faction || current.overview.faction,
    },
    physical: {
      ...current.physical,
      height: imported.physical?.height || current.physical.height,
      weight: imported.physical?.weight || current.physical.weight,
      build: imported.physical?.build || current.physical.build,
      eyes: imported.physical?.eyes || current.physical.eyes,
      hair: imported.physical?.hair || current.physical.hair,
      skin: imported.physical?.skin || current.physical.skin,
      scars: imported.physical?.scars || current.physical.scars,
      clothing: imported.physical?.clothing || current.physical.clothing,
      voice: imported.physical?.voice || current.physical.voice,
      posture: imported.physical?.posture || current.physical.posture,
      marks:
        imported.physical?.distinguishing_feature ||
        imported.physical?.marks ||
        current.physical.marks,
    },
    lore: {
      ...current.lore,
      backstory: imported.overview?.bio || imported.lore?.backstory || current.lore.backstory,
    },
    derivedStats: {
      ...current.derivedStats,
      hpCurrent: Number(imported.overview?.hp || imported.derivedStats?.hpCurrent || current.derivedStats.hpCurrent),
      hpMax: Number(imported.overview?.hp || imported.derivedStats?.hpMax || current.derivedStats.hpMax),
      ac: Number(imported.overview?.ac || imported.derivedStats?.ac || current.derivedStats.ac),
      speed: imported.overview?.speed || current.derivedStats.speed,
      initiative: imported.overview?.initiative || current.derivedStats.initiative,
    },
    equipment: inventory.length
      ? classifyInventoryItems(inventory)
      : current.equipment,
    signatureAttributes: {
      ...current.signatureAttributes,
      ...(imported.traits
        ? {
            reputation: imported.traits.reputation || current.signatureAttributes.reputation,
            vice: imported.traits.vice || current.signatureAttributes.vice,
            virtue: imported.traits.virtue || current.signatureAttributes.virtue,
            fear: imported.traits.fear || current.signatureAttributes.fear,
            obsession: imported.traits.obsession || current.signatureAttributes.obsession,
            tell: imported.traits.tell || current.signatureAttributes.tell,
            loyalty: imported.traits.loyalty || current.signatureAttributes.loyalty,
            blindSpot: imported.traits.blind_spot || current.signatureAttributes.blindSpot,
            survivalInstinct: imported.traits.survival_instinct || current.signatureAttributes.survivalInstinct,
            legacyFear: imported.traits.legacy_fear || current.signatureAttributes.legacyFear,
          }
        : {}),
    },
    personality: {
      ...current.personality,
      traits: imported.traits?.virtue || current.personality.traits,
      ideals: imported.traits?.loyalty || current.personality.ideals,
      flaws: imported.traits?.vice || current.personality.flaws,
      fears: imported.traits?.fear || current.personality.fears,
    },
    stats: nextStats,
  };
}
