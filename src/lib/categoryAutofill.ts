import { genreFlavorGuidance, genreFlavorValue } from "./genreFlavor";

export interface AutofillCategory {
  id: string;
  label: string;
  guidance: string;
  detail: "short" | "detailed" | "numeric";
}

export interface AutofillContext {
  name?: string;
  characterClass?: string;
  sheetStyle?: string;
  lore?: string;
  origin?: string;
  faction?: string;
  race?: string;
  level?: string;
  currentValue?: string;
  sheet?: unknown;
}

const cat = (id: string, label: string, guidance: string, detail: AutofillCategory["detail"] = "detailed"): AutofillCategory => ({ id, label, guidance, detail });

export const AUTOFILL_CATEGORIES: AutofillCategory[] = [
  cat("summon.name", "Character Name", "A memorable full name fitting the genre, lineage, and class.", "short"),
  cat("summon.class", "Character Class / Archetype", "A specific class and archetype with a distinctive role.", "short"),
  cat("summon.level", "Level / Tier", "Only an integer from 1 to 30.", "numeric"),
  cat("summon.lore", "Character Lore", "Three to five sentences covering origin, conflict, oath, and present drive."),
  cat("summon.inventory", "Inventory Items", "Eight to twelve comma-separated, genre-appropriate items with evocative names."),
  cat("summon.style", "Visual Codex Genre", "Only one canonical sheet style name.", "short"),
  cat("name", "Character Name", "A memorable full name fitting the character.", "short"),
  cat("title", "Title / Epithet", "An evocative title or epithet earned through deeds.", "short"),
  cat("player", "Keeper / Player", "A keeper or player label fitting the dossier.", "short"),
  ...([
    ["race","Race / Lineage"],["age","Age"],["gender","Gender / Pronouns"],["alignment","Alignment"],
    ["classRole","Class / Role"],["level","Level / Tier"],["origin","Origin"],["faction","Faction / Order"],
  ] as const).map(([k,label]) => cat(`overview.${k}`, label, `Detailed ${label.toLowerCase()} consistent with all supplied context; include history or consequence, not a bare label.`, k==="origin"||k==="faction" ? "detailed" : "short")),
  ...([
    ["height","Height"],["weight","Weight"],["build","Build"],["eyes","Eyes"],["hair","Hair"],["skin","Skin"],
    ["marks","Distinguishing Marks"],["scars","Scars / Tattoos"],["clothing","Clothing Style"],["voice","Voice"],["posture","Posture / Movement"],
  ] as const).map(([k,label]) => cat(`physical.${k}`, label, `Vivid, specific ${label.toLowerCase()} detail that a portrait artist could use.`, k==="height"||k==="weight" ? "short" : "detailed")),
  cat("lore.backstory","Detailed Backstory","Four to six sentences: origin, rupture, oath, cost, and current quest."),
  cat("lore.childhood","Childhood","Three detailed sentences about upbringing, formative relationships, and what was learned or lost."),
  cat("lore.formative","Formative Events","Three detailed sentences about the event that changed the character and its lasting consequence."),
  cat("lore.motivations","Motivations","Three detailed sentences: public goal, private need, and what the character will sacrifice."),
  cat("lore.secrets","Secrets","Three detailed sentences: the hidden truth, who could expose it, and what happens if it surfaces."),
  cat("lore.world","World Context","Three detailed sentences placing the character in a specific world, conflict, and power struggle."),
  cat("abilities.name","Ability Name","A distinctive ability name.", "short"),
  cat("abilities.desc","Ability Description","Three sentences: effect, tactical use, limitation or cost."),
  cat("abilities.type","Ability Type","Primary, Active, Passive, Reaction, or Ultimate with a qualifier.", "short"),
  cat("abilities.cooldown","Ability Cooldown","A concrete cooldown such as At will, 3 rounds, or 1/day.", "short"),
  cat("abilities.cost","Ability Cost","A concrete resource cost tied to the class.", "short"),
  cat("skills.name","Skill Proficiency","A specific proficiency name.", "short"),
  cat("magic","System & Magic Rules","Three detailed sentences: source, rules, limits, and visible manifestation."),
  cat("weaknesses","Weaknesses","Three detailed sentences: vulnerability, trigger, and how allies can cover it."),
  ...([
    ["primaryWeapon","Primary Weapons & Catalysts"],["secondaryFocus","Secondary Foci & Off-Hand"],
    ["armor","Armor, Robes & Chassis"],["utilityTools","Utility Tools & Field Kits"],
    ["consumables","Consumables & Elixirs"],["relics","Relics & Quest Artifacts"],["currency","Currency, Barter & Debts"],
  ] as const).map(([k,label]) => cat(`equipment.${k}`, label, `Detailed ${label.toLowerCase()}: named items, condition, history, and practical use.`)),
  ...([
    ["reputation","Reputation"],["vice","Vice"],["virtue","Virtue"],["fear","Fear"],["obsession","Obsession"],
    ["tell","Tell"],["loyalty","Loyalty"],["blindSpot","Blind Spot"],["survivalInstinct","Survival Instinct"],["legacyFear","Legacy Fear"],
  ] as const).map(([k,label]) => cat(`signatureAttributes.${k}`, label, `Two detailed sentences showing this ${label.toLowerCase()} in behavior and consequence.`)),
  ...([
    ["traits","Core Traits"],["ideals","Ideals & Axioms"],["flaws","Flaws & Fatal Errors"],
    ["fears","Fears & Triggers"],["mannerisms","Mannerisms & Habits"],["speech","First-Person Quote & Voice"],
  ] as const).map(([k,label]) => cat(`personality.${k}`, label, `Two to three detailed, character-specific sentences for ${label.toLowerCase()}.`)),
  ...([
    ["allies","Allies & Companions"],["enemies","Enemies & Rivals"],["mentors","Mentors & Patrons"],["family","Family, Kin & Sworn Oaths"],
  ] as const).map(([k,label]) => cat(`relationships.${k}`, label, `Named ${label.toLowerCase()}, their history with the character, present tension, and what each side wants.`)),
  cat("derivedStats.resourceName","Class Resource","A named class resource tied to the archetype.", "short"),
  cat("derivedStats.initiative","Initiative","Only a signed modifier such as +3.", "short"),
  cat("derivedStats.speed","Movement Speed","A concrete speed with unit and movement flavor.", "short"),
  cat("derivedStats.passives","Passive Skills & Specializations","Three detailed passive specializations, one per line."),
  cat("stats.desc","Attribute Description","Two sentences explaining how this attribute shows in action and where it fails."),
];

const BY_ID = new Map(AUTOFILL_CATEGORIES.map((c) => [c.id, c]));
export function autofillCategoryById(id: unknown): AutofillCategory | undefined {
  return typeof id === "string" ? BY_ID.get(id) : undefined;
}

function pick<T>(items: readonly T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

export function generateCategoryFallback(id: string, context: AutofillContext = {}, seed = Date.now()): string {
  const category = autofillCategoryById(id);
  if (!category) throw new Error(`Unknown autofill category: ${id}`);
  const name = context.name?.trim() || "the summoned wanderer";
  const cls = context.characterClass?.trim() || "oathbound adventurer";
  const style = context.sheetStyle?.trim() || "Gothic Dark Fantasy";
  const flavored = genreFlavorValue(id, style, seed, name);
  if (flavored) return flavored;
  const origin = context.origin?.trim() || "a borderland sanctuary that no longer appears on honest maps";
  const faction = context.faction?.trim() || "the keepers who first recognized the calling";
  const race = context.race?.trim() || "a lineage marked by old bargains";
  const motif = pick(["a silver thread tied around the left wrist","a key that warms near buried doors","a scar that aches before betrayal","a coin stamped with two different moons","a name whispered by strangers who should not know it"], seed);
  const cost = pick(["every victory leaves one memory thinner than before","the power answers fastest when someone else is in danger","rest comes only after the day's dead are named","old allies recognize the face but not always the person behind it"], seed >> 3);

  const short: Record<string,string> = {
    "summon.name": pick(["Mara Voss","Kaelen Thorn","Sera Nightbloom","Orin Vale","Lyra Ashmere"], seed),
    "name": pick(["Mara Voss","Kaelen Thorn","Sera Nightbloom","Orin Vale","Lyra Ashmere"], seed),
    "summon.class": pick(["Thornwood Warden","Gravebound Knight","Void Alchemist","Storm Herald","Relic Hunter"], seed),
    "summon.level": String(3 + (Math.abs(seed) % 13)),
    "summon.style": style,
    "title": `${cls} of ${origin.replace(/^the /i,"")}`,
    "player": "WorldVision Summoned Creation",
    "overview.race": race,
    "overview.gender": pick(["Female (she/her)","Male (he/him)","Nonbinary (they/them)"], seed),
    "overview.alignment": pick(["Neutral Good, oath before law","Chaotic Good, mercy before orders","Lawful Neutral, contract before comfort"], seed),
    "overview.classRole": cls,
    "overview.level": `Level ${context.level?.trim() || 3 + (Math.abs(seed) % 13)}`,
    "physical.height": pick(["5'9\" with a long, balanced stride","6'1\" and impossible to overlook in a doorway","5'6\" built low to the ground and quick to pivot"], seed),
    "physical.weight": pick(["168 lbs of lean, travel-hardened muscle","205 lbs carried like armor","142 lbs, light on rooftops and softer on snow"], seed),
    "abilities.name": pick(["Oathfire Verdict","Thornstep Reprisal","Graveward Resonance","Moonlit Severance"], seed),
    "abilities.type": pick(["Primary","Active","Reaction","Ultimate"], seed),
    "abilities.cooldown": pick(["At will","2 rounds","3 rounds","1/day"], seed),
    "abilities.cost": pick(["2 Focus","1 Oath Charge","3 Mana","1 Resolve"], seed),
    "skills.name": pick(["Oathcraft & Negotiation","Relic Identification","Battlefield Perception","Survival & Tracking"], seed),
    "derivedStats.resourceName": pick(["Oath Charges","Resolve","Aether Focus","Grit"], seed),
    "derivedStats.initiative": `+${1 + (Math.abs(seed) % 5)}`,
    "derivedStats.speed": pick(["30 ft, silent over broken ground","35 ft with a predator's first step","30 ft, climbing as easily as walking"], seed),
  };
  if (short[id]) return short[id];

  const detailed: Record<string,string> = {
    "summon.lore": `${name} is a ${cls} from ${origin}, sworn to ${faction} after surviving the night the old wards failed. The calling left ${motif}, a sign allies trust and enemies hunt. Now ${name} crosses the borderlands to repay the debt before ${cost}.`,
    "summon.inventory": `Oathbound primary weapon, warded traveling cloak, brass compass that points toward broken promises, field journal bound in dark leather, three healing draughts, silvered lockpicks, storm lantern, map case, spare weapon oil, and a relic fragment wrapped in consecrated cloth`,
    "lore.backstory": `${name} began in ${origin}, where a ${cls} was expected to serve quietly and die without troubling history. That plan ended when the wards failed and ${name} chose strangers over orders, earning both exile and the protection of ${faction}. The rescue left ${motif}, proof that the bargain was real. Since then every road has led toward the people who engineered the failure, and every answer has raised the price of the next one. ${name} keeps moving because stopping would mean admitting how much of the old life cannot be recovered.`,
    "lore.childhood": `${name} grew up in ${origin}, learning early which adults lied kindly and which told the truth cruelly. A patient mentor turned chores into training, hiding lessons in mending, listening, and carrying water without spilling a drop. The child who once hid from thunder became the adult who walks toward it, but the old fear still returns in quiet rooms.`,
    "lore.formative": `The defining break came when ${name} disobeyed a direct order to abandon a trapped convoy outside ${origin}. The rescue succeeded, the punishment was public, and ${faction} quietly marked the name for a different kind of service. ${name} learned that obedience and honor are not the same thing, a lesson that still complicates every alliance.`,
    "lore.motivations": `${name} publicly seeks to restore what was broken at ${origin} and prove that ${faction} chose correctly. Privately, the drive is narrower and harder: to become someone the lost would recognize without flinching. When forced to choose, ${name} will sacrifice reputation, comfort, and safety before surrendering another person to the same machinery that caused the exile.`,
    "lore.secrets": `${name} carries ${motif}, and it is not a blessing but collateral on a bargain made during the ward failure. One surviving witness knows the exact words spoken that night and has begun selling fragments of the story to interested powers. If the full truth surfaces, ${faction} may be forced to disown its champion and old enemies will gain a lawful excuse to hunt openly.`,
    "lore.world": `${name} moves through a ${style} world where ${origin} sits on a fault line between dying institutions and hungry new powers. ${faction} holds influence through favors, archives, and carefully timed mercy rather than open armies. Every border town is deciding whether safety is worth obedience, and ${name} has become an inconvenient symbol in that argument.`,
    "relationships.enemies": `${name} is hunted by the Pale Auditor, a courteous investigator who collects broken oaths and believes mercy is accounting fraud. Their rivalry began at ${origin}, where the Auditor lost a perfect record and ${name} lost a home. The Auditor wants a public confession; ${name} wants the ledger burned before it can be used against everyone named inside it.`,
  };
  if (detailed[id]) return detailed[id];

  if (id.startsWith("equipment.")) {
    return `${name}'s ${category.label.toLowerCase()} are chosen for work as a ${cls}, maintained after every journey and marked with the sign of ${faction}. The centerpiece carries visible repairs from ${origin}, each one a lesson rather than a flaw. Nothing is decorative without also being useful, and every item has a practiced place in the dark.`;
  }
  if (id.startsWith("physical.")) {
    return `${name}'s ${category.label.toLowerCase()} carries the stamp of ${origin} and years spent as a ${cls}: distinctive at a glance, harder to forget up close, and changed by travel, weather, and old injuries. It tells strangers a story before a word is spoken, which ${name} sometimes uses and sometimes resents.`;
  }
  if (id.startsWith("relationships.")) {
    return `${name}'s ${category.label.toLowerCase()} include people bound by rescue, debt, and shared danger rather than easy affection. They know which promises ${name} keeps without being asked and which subjects end conversations. Their loyalty is real, tested, and never free, because everyone connected to ${faction} eventually pays for proximity.`;
  }
  if (id === "derivedStats.passives") {
    return `${cls} Core Focus: ${name} reads a battlefield through the discipline of ${faction}, gaining clarity when allies are threatened.\n${race} Heritage: old instincts surface under pressure, sharpening perception and resolve.\nOathbound Endurance: pain and fear are catalogued, carried, and spent only when they can buy someone else a chance.`;
  }
  return `${name}'s ${category.label.toLowerCase()} is shaped by service as a ${cls}, exile from ${origin}, and the expectations of ${faction}. It shows most clearly under pressure, when practiced virtues and old wounds pull in opposite directions. The result is not a slogan but a pattern companions can predict, enemies can exploit, and ${name} is still learning to govern, especially because ${cost}.`;
}

export function buildCategoryAutofillPrompt(category: AutofillCategory, context: AutofillContext): string {
  const safeContext = JSON.stringify(context).slice(0, 12000);
  return [
    `Generate ONLY the value for the WorldVision Summons category "${category.label}" (${category.id}).`,
    `Requirement: ${category.guidance}`,
    category.detail === "detailed"
      ? "Write detailed, specific text, normally 2-4 sentences unless the category is a list. No placeholders, no markdown, no label prefix."
      : "Write a specific value with useful detail where the field allows it. No placeholders, no markdown, no label prefix.",
    "Preserve every supplied fact. Do not contradict names, class, style, lore, origin, faction, race, or level in context.",
    genreFlavorGuidance(context.sheetStyle),
    `Context JSON: ${safeContext}`,
  ].join("\n");
}
