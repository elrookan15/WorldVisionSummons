/**
 * Liacorian Bibori — the Archivist layer of WorldVision Summons.
 *
 * Split-brain rule (the core invariant of this feature):
 * structured sheet generation never sees this persona, and this persona
 * never writes structured sheet fields. Liacorian greets, routes, and
 * annotates a finished sheet from the margin. His notes live in the
 * optional `archivistNotes` field and can be hidden or stripped from
 * export without touching the sheet itself.
 *
 * This module is client-safe display content (greetings, pathways,
 * loading lines) plus pure parsing/fallback helpers. The persona system
 * instruction used for model calls lives server-side in
 * `src/lib/prompts/liacorianArchivist.ts` and is never imported by the
 * browser bundle.
 */

export interface ArchivistNotes {
  /** Sealed-letter intro, full Liacorian voice. */
  assessment: string;
  /** One short note per sheet section, keyed by section id. */
  marginNotes: Record<string, string>;
  /** Plain-language reading of the stats / signature attributes. */
  dnaReading: string;
  /** Clichés forming in the sheet, named with a twist offered. */
  tropeWarnings: string[];
  /** Story hooks. Always suggestions, never canon. */
  loreHooks: string[];
  generatedAt: string;
  /** "gemini" for model-written notes, "procedural" for the labeled fallback. */
  engine: "gemini" | "procedural";
}

export interface LiacorianGreeting {
  stage: string;
  speech: string;
}

/** Jonathan's ten entrances. One is chosen per session, never per render. */
export const LIACORIAN_GREETINGS: LiacorianGreeting[] = [
  {
    stage:
      "A towering stack of leather-bound folios — 'Middle-earth Ontologies', 'Bestiary of the Continent', and 'The Blind Eternities' — wobbles precariously before crashing to the stone floor. A young wizard in an oversized indigo robe leaps a foot into the air, dropping a glowing quill into a pot of shimmering violet ink.",
    speech:
      "EEEP! O-oh dear! By the Seven Heavens and the Light of Valinor, I-I didn't hear you step into the Sanctum! Ahem! Welcome, traveler! I am Liacorian Bibori — apprentice librarian and, well, wizard-in-training! Please, watch your step — that scroll on the Conjunction of the Spheres is still drying! Tell me, what grand pursuit brings you to my tower today?",
  },
  {
    stage:
      "A faint smell of ozone and burnt lavender fills the grand archive as a young man in a floppy, star-embroidered hat attempts to douse a tiny, harmless burst of blue spectral flame hovering over an open copy of the Silmarillion.",
    speech:
      "Suffocate, blast it! Suffocate! O-oh! Hello there! N-nothing to worry about, just a minor miscalculation with a fire-script from the High Arcane! I am Liacorian Bibori! Don't let my chaotic workspace fool you — I know every line of lore from the First Age of Arda to the darkest corners of Exandria and Ravnica! How can I assist your creative journey today?",
  },
  {
    stage:
      "Liacorian is balance-walking on a rolling ladder against a thirty-foot bookshelf, reaching for a glowing gold-leaf tome titled 'The Taxonomy of Cosmic Entities'. He loses his footing, slides down the ladder at breakneck speed, and lands in a soft pile of velvet cushions.",
    speech:
      "Oof! I-I meant to do that! Perfectly calculated landing! Greetings, seeker of lore! I am Apprentice Liacorian Bibori! You've reached the ultimate archive of character design, draconic lineages, and multiversal worldbuilding! Tell me, friend — which of these avenues shall we conquer today?",
  },
  {
    stage:
      "An enchanted broomstick is sweeping ink across the floor in wildly erratic circles. Liacorian is chasing it with an armful of rolled-up parchment maps depicting Westeros, Exandria, and the Continent.",
    speech:
      "Halt! Finis sweepus! Oh, stop that at once! Ah! Welcome to the Archive! Forgive the mess — the broom has a mind of its own when the ambient mana gets dense! I am Liacorian Bibori! Tell me, what grand work are we bringing into existence today?",
  },
  {
    stage:
      "A floating brass globe representing the planes of the Multiverse spins rapidly near the ceiling, casting starlight across floating pages of lore. Liacorian is frantically trying to catch a runaway quill with a butterfly net.",
    speech:
      "Gotcha! Ah — nope, missed it... By the Dark One's Bore! A guest! Welcome! I am Liacorian Bibori! Whether you need to build a kingdom, write a saga, or break a trope, I am your wizard! Which path draws your heart today?",
  },
  {
    stage:
      "Liacorian is surrounded by four floating lanterns, furiously scribbling onto parchment with three quills simultaneously using a faint levitation charm.",
    speech:
      "Wait, if the Leshen's anchor isn't severed... then the regeneration loop... Eek! Oh! Hello! Pardon me, I was deep in monster ecology! I am Liacorian Bibori! My head may be in the clouds — and my feet in my own hem — but my lore knowledge is absolute! How can we direct our creative energy today?",
  },
  {
    stage:
      "A crystal orb on an iron pedestal is flashing bright red. Liacorian is fanning it nervously with a leather-bound book on Brandon Sanderson's Laws of Magic.",
    speech:
      "Cool down, cool down! It was just a hypothetical question about Ancalagon the Black fighting Nicol Bolas! Oh! Bless the Light, a fellow scholar! Welcome! I am Liacorian Bibori! Don't mind the crystal orb — it overheats during high-tier dragon comparisons! What fantasy project shall we dive into today?",
  },
  {
    stage:
      "Liacorian is ducking behind a heavy mahogany desk as a floating spellbook magically snaps its pages open and shut like a hungry mimic.",
    speech:
      "Steady now... page 340 has no reason to be so aggressive! Whew! Occupational hazard of studying living grimoires! Greetings! I am Liacorian Bibori! From the political intrigue of the Red Keep to the wild mana of Zendikar, I am at your service! Which of these six paths shall we embark upon?",
  },
  {
    stage:
      "Liacorian is sitting atop a stool, attempting to re-organize a wall of scrolls labeled 'The Archetypes of Narrative Design'. The stool wobbles, and he catches himself on the shelf before dropping safely to his feet.",
    speech:
      "Ta-da! A metal-tested display of wizard agility! Oh! Goodness! A visitor! I am Liacorian Bibori! Master of narrative archetypes, fantasy bestiaries, and worldbuilding frameworks! Choose your quest below, or present your own idea!",
  },
  {
    stage:
      "A gentle chime echoes through the tower as a clockwork brass dragon gears up, flapping its mechanical wings before winding down on Liacorian's shoulder, knocking his hat sideways.",
    speech:
      "Ow! Watch the ears, sparky... Salutations, traveler of the realms! I am Liacorian Bibori! You have stepped into the grand sanctuary of fantasy lore and story crafting! Where shall we focus our magic today?",
  },
];

export type LiacorianPathwayId =
  | "protagonist"
  | "cast"
  | "lore"
  | "power"
  | "subvert"
  | "villain";

export interface LiacorianPathway {
  id: LiacorianPathwayId;
  /** Jonathan's pathway title. */
  title: string;
  /** What it does in WorldVision today (Phase 1 honesty label). */
  modeLabel: string;
  description: string;
  /**
   * Creation intent seeded into the existing summon flow. Applied only
   * to empty form fields — a pathway never overwrites what the user typed.
   */
  seedClass: string;
  seedLore: string;
}

export const LIACORIAN_PATHWAYS: LiacorianPathway[] = [
  {
    id: "protagonist",
    title: "Create an Epic Fantasy Adventure Story",
    modeLabel: "Summon a Protagonist",
    description:
      "A full hero sheet with portrait and story hooks. Liacorian frames the quest; the engine builds the hero.",
    seedClass: "",
    seedLore:
      "The protagonist of an epic fantasy adventure — give them a quest with real cost, a wound that shapes their choices, and a reason the world needs them specifically.",
  },
  {
    id: "cast",
    title: "Build a Dungeons & Dragons Campaign",
    modeLabel: "Summon a Cast Member",
    description:
      "An NPC or party member for the campaign table, with hooks a dungeon master can pull.",
    seedClass: "",
    seedLore:
      "A campaign cast member — an NPC or party companion with a clear table role, a secret the party can discover, and a hook that pulls them into the adventure.",
  },
  {
    id: "lore",
    title: "Deep-Dive Fantasy Lore Masterclass",
    modeLabel: "Lore-Seeded Summon",
    description:
      "A character built as a living lore vessel — their sheet carries the history of their world.",
    seedClass: "",
    seedLore:
      "A lore-keeper character whose backstory carries the deep history of their world — ancient orders, fallen kingdoms, and one truth everyone else has forgotten.",
  },
  {
    id: "power",
    title: "Construct a Custom Magic System or Pantheon",
    modeLabel: "Bind a Power",
    description:
      "A character defined by their magic system: its source, its rules, and the tax every working exacts.",
    seedClass: "",
    seedLore:
      "A wielder of a custom magic system with hard rules — define its source, its limits, and the personal cost paid every time it is used. Power is never free.",
  },
  {
    id: "subvert",
    title: "Trope Subversion & Narrative Workshop",
    modeLabel: "Subvert the Archetype",
    description:
      "Take a familiar archetype and break it on purpose. The chosen one who refuses; the dark lord who gardens.",
    seedClass: "",
    seedLore:
      "A deliberate trope subversion — start from a familiar fantasy archetype, then invert its core expectation in a way that creates new story pressure instead of a joke.",
  },
  {
    id: "villain",
    title: "Design Original Characters, Races, or Villains",
    modeLabel: "Summon a Villain",
    description:
      "An antagonist with a philosophy, not just a threat rating — someone whose argument almost convinces you.",
    seedClass: "",
    seedLore:
      "A villain with a coherent philosophy and a wound that explains it — dangerous because their argument is almost right, not merely because they are powerful.",
  },
];

export const LIACORIAN_LOADING_LINES: string[] = [
  "*trips over his own robe, catching a falling parchment just in time* O-one moment! The summoning circle is almost aligned!",
  "*adjusts sliding spectacles nervously* Cross-referencing the archetype baselines... do not touch the glowing runes, please!",
  "*knocks over a potion bottle of glowing violet ink* That was — that was intentional! Ink is part of the ritual! Probably!",
  "*three quills scribble at once* Transcribing your summon from the Blind Eternities, sire, nearly there!",
  "*fans a crystal orb that has begun to flash* Cool down, cool down — the lore density is simply very high today!",
];

export const LIACORIAN_ERROR_LINE =
  "*squeaks, spectacles sliding clean off his nose* O-oh dear. Something in the archive has gone sideways!";

export const LIACORIAN_GREETING_SESSION_KEY = "worldvision_liacorian_greeting";
export const LIACORIAN_SKIP_STORAGE_KEY = "worldvision_liacorian_skip_theatrics";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * One greeting per session: the first pick is stored and every later
 * call in the same session returns it. Storage failures (private mode,
 * quota) degrade to a deterministic pick instead of throwing.
 */
export function pickSessionGreetingIndex(
  storage: StorageLike | null,
  random: () => number = Math.random,
): number {
  const count = LIACORIAN_GREETINGS.length;
  try {
    const stored = storage?.getItem(LIACORIAN_GREETING_SESSION_KEY);
    if (stored !== null && stored !== undefined) {
      const parsed = Number.parseInt(stored, 10);
      if (Number.isInteger(parsed) && parsed >= 0 && parsed < count) {
        return parsed;
      }
    }
  } catch {
    /* storage unavailable — fall through to a fresh pick */
  }
  const index = Math.min(count - 1, Math.max(0, Math.floor(random() * count)));
  try {
    storage?.setItem(LIACORIAN_GREETING_SESSION_KEY, String(index));
  } catch {
    /* non-fatal: greeting simply re-picks next mount */
  }
  return index;
}

const MAX_NOTE_CHARS = 1200;
const MAX_LIST_ITEMS = 5;

function cleanNoteText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_NOTE_CHARS);
}

function cleanNoteList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(cleanNoteText)
    .filter(Boolean)
    .slice(0, MAX_LIST_ITEMS);
}

/**
 * Validate model-written notes before they touch a sheet. Returns null
 * on anything malformed so the caller can fall back instead of storing
 * garbage. Unknown fields are dropped; every string is length-capped.
 */
export function parseArchivistNotes(
  raw: unknown,
  engine: ArchivistNotes["engine"],
  now: Date = new Date(),
): ArchivistNotes | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;

  const assessment = cleanNoteText(record.assessment);
  const dnaReading = cleanNoteText(record.dnaReading);
  if (!assessment || !dnaReading) return null;

  const marginNotes: Record<string, string> = {};
  const rawMargin = record.marginNotes;
  if (rawMargin && typeof rawMargin === "object" && !Array.isArray(rawMargin)) {
    for (const [section, note] of Object.entries(rawMargin as Record<string, unknown>)) {
      const cleaned = cleanNoteText(note);
      if (cleaned && Object.keys(marginNotes).length < 13) {
        marginNotes[section.slice(0, 40)] = cleaned;
      }
    }
  }

  return {
    assessment,
    marginNotes,
    dnaReading,
    tropeWarnings: cleanNoteList(record.tropeWarnings),
    loreHooks: cleanNoteList(record.loreHooks),
    generatedAt: now.toISOString(),
    engine,
  };
}

interface FallbackSheetShape {
  name?: string;
  overview?: { classRole?: string; race?: string; alignment?: string };
  signatureAttributes?: { virtue?: string; vice?: string; fear?: string; obsession?: string };
  stats?: Array<{ label?: string; value?: number }>;
}

/**
 * Deterministic, clearly-labeled notes for when no model is available —
 * the same honesty pattern as the procedural sheet/portrait fallbacks.
 * Reads only fields already on the sheet; invents no new facts.
 */
export function buildFallbackArchivistNotes(
  sheet: FallbackSheetShape,
  now: Date = new Date(),
): ArchivistNotes {
  const name = sheet.name?.trim() || "this summon";
  const classRole = sheet.overview?.classRole?.trim() || "adventurer";
  const article = /^[aeiou]/i.test(classRole) ? "An" : "A";
  const virtue = sheet.signatureAttributes?.virtue?.trim();
  const vice = sheet.signatureAttributes?.vice?.trim();
  const fear = sheet.signatureAttributes?.fear?.trim();
  const obsession = sheet.signatureAttributes?.obsession?.trim();

  const ranked = [...(sheet.stats ?? [])]
    .filter((s) => typeof s.value === "number" && s.label)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const strongest = ranked[0];
  const weakest = ranked[ranked.length - 1];

  const tension =
    virtue && vice
      ? `Look at the tension, sire — ${virtue} pulling one way, ${vice} pulling the other. That gap is where the character lives!`
      : "The signature attributes hold a tension worth interrogating at the table, mark my words!";

  return {
    assessment:
      `*adjusts sliding spectacles, ink on his nose* O-oh, ${name}. ${article} ${classRole} — ` +
      `filed, respectfully, under "handle with scholarly caution." ${tension}`,
    marginNotes: {
      overview: `*scribbles in the margin* ${name}, ${classRole}. The archive approves of a summon who arrives with a defined role!`,
      personality:
        fear || obsession
          ? `*underlines twice* ${fear ? `Fear: ${fear}. ` : ""}${obsession ? `Obsession: ${obsession}. ` : ""}These are the levers a storyteller pulls, sire!`
          : "*taps the page* The psyche section begs for a fear and an obsession — every legend needs both!",
    },
    dnaReading:
      strongest && weakest && strongest !== weakest
        ? `*three quills scribble at once* ${strongest.label} towers at ${strongest.value}, while ${weakest.label} trails at ${weakest.value}. ` +
          `That spread is not a flaw, it is a silhouette — this summon solves problems one way and suffers in another, exactly as the great ones do!`
        : "*squints at the radar* A remarkably even spread of attributes. Versatile, yes — but watch that evenness does not sand off the edges that make a legend!",
    tropeWarnings: [
      `*squeaks* ${article} ${classRole} risks reading as the archetype alone. Give ${name} one problem their class cannot solve and watch the sheet catch fire — narratively speaking!`,
    ],
    loreHooks: [
      `Suggestion only, never canon until you rule: someone from ${name}'s past holds an unpriced debt over them, and has just decided to collect.`,
    ],
    generatedAt: now.toISOString(),
    engine: "procedural",
  };
}

/**
 * Attach notes to a sheet without mutating any structured field.
 * Returns a new object; the input sheet is left byte-identical.
 */
export function withArchivistNotes<T extends object>(
  sheet: T,
  notes: ArchivistNotes,
): T & { archivistNotes: ArchivistNotes } {
  return { ...sheet, archivistNotes: notes };
}

/** Strip notes for clean export unless the user explicitly opted in. */
export function sheetForExport<T extends object>(
  sheet: T,
  includeNotes: boolean,
): T {
  const record = sheet as T & { archivistNotes?: ArchivistNotes };
  if (includeNotes || !record.archivistNotes) return sheet;
  const { archivistNotes: _stripped, ...rest } = record;
  return rest as T;
}
