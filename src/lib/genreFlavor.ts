/**
 * Visual Codex genre flavor lock.
 *
 * Instant summon, category autofill, and proposal/quick-preset fallbacks
 * used to share one fantasy pool (crowns, winters, tribal marks, wilderness
 * metaphors) no matter which sheet style was rolled. Each of the 13 genres
 * owns its own currency, consumables, marks, age unit, metaphor domain, and
 * materials. Selection is data plus a seed or the caller's RNG. No network,
 * no model, no secrets.
 */
import {
  CANONICAL_SHEET_STYLES,
  canonicalizeSheetStyle,
  type CanonicalSheetStyle,
} from "./themeMap";

export interface GenreFlavor {
  style: CanonicalSheetStyle;
  /** Lowercase substring that currency text must contain. */
  currencyToken: string;
  currencyLabel: string;
  formatCurrency: (amount: number) => string;
  consumables: readonly string[];
  marks: readonly string[];
  scars: readonly string[];
  /** Lowercase substring that age text must contain. */
  ageUnit: string;
  formatAge: (count: number) => string;
  metaphorDomain: string;
  speech: readonly string[];
  voice: readonly string[];
  clothing: readonly string[];
  utility: readonly string[];
  relics: readonly string[];
  foci: readonly string[];
  /** Lowercase leakage phrases that must not appear in this genre's flavor text. */
  forbidden: readonly string[];
}

function lines(domain: string, voiceA: string, voiceB: string): { speech: readonly string[]; voice: readonly string[] } {
  return {
    speech: [
      `Concise and specific, rich in metaphors of ${domain}. The second sentence keeps the same world and does not borrow another genre's gods, coins, or weather.`,
      `They speak in metaphors of ${domain}, concrete enough to stage and impossible to file under a different codex. Pressure makes the imagery sharper, not generic.`,
    ],
    voice: [voiceA, voiceB],
  };
}

const FLAVORS: Record<CanonicalSheetStyle, GenreFlavor> = {
  "Gothic Dark Fantasy": {
    style: "Gothic Dark Fantasy",
    currencyToken: "grave-silver",
    currencyLabel: "grave-silver tithes",
    formatCurrency: (amount) => `${amount} grave-silver tithes`,
    consumables: [
      "vial of grave oil, cold ash tea, and bone salve",
      "funerary myrrh, black bread, and a draught of still blood-warmth",
    ],
    marks: ["catacomb brands along the forearms", "ossuary ink filigree at the throat"],
    scars: ["candle-burn across the knuckles", "nail-scratch liturgy down the ribs"],
    ageUnit: "crypt-winters",
    formatAge: (count) => `${count} crypt-winters`,
    metaphorDomain: "graves, candle-soot, and the long dark",
    ...lines(
      "graves, candle-soot, and the long dark",
      "Chapel-hushed baritone that frays when the names of the unburied are spoken aloud.",
      "Dry, close, and formal, as if every sentence were being entered in a death-ledger.",
    ),
    clothing: [
      "tattered shroud-wool and iron reliquary fittings",
      "mourning velvet under a coat of stitched funeral palls",
    ],
    utility: ["warding chalk, iron bell, and a pouch of grave dust", "embalming wax, bone chisel, and a shuttered lantern"],
    relics: ["cracked child-saint medallion", "keystone splinter from a sunken ossuary"],
    foci: ["bone-handled chime", "reliquary locket that stays cold"],
    forbidden: [
      "credchip", "imperial gold", "ryo", "scrap scrip", "sun credit", "pixel",
      "stim patch", "boiler-year", "render-token", "ichor-token", "mana-shard",
      "void-tithe", "sovereign", "dust-year", "harvests", "med-gel",
    ],
  },
  Cyberpunk: {
    style: "Cyberpunk",
    currencyToken: "credchip",
    currencyLabel: "corporate credchips",
    formatCurrency: (amount) => `${amount} corporate credchips`,
    consumables: [
      "stim patches, med-gel, and synth rations",
      "nano-repair injector, coolant ampules, and a sealed protein bar",
    ],
    marks: ["circuit tattoos ringing a subdermal port", "fiber-optic inlay under the jaw"],
    scars: ["cauterized jack-scar at the temple", "laser score across the chrome collar"],
    ageUnit: "cycles",
    formatAge: (count) => `${count} cycles`,
    metaphorDomain: "signal, static, and black ICE",
    ...lines(
      "signal, static, and black ICE",
      "Clipped street cadence with a static rasp on the hard consonants.",
      "Flat, monitored, and precise, like a dispatch channel that never quite clears.",
    ),
    clothing: [
      "ballistic synth-leather trench with chromed seams",
      "faraday-weave jacket over a lighted dermal undersuit",
    ],
    utility: ["credstick, signal jammer, and a monofilament spool", "data tap, biometric bypass, and a spare battery brick"],
    relics: ["cracked black-ICE shard", "uncracked syndicate cryptex"],
    foci: ["wrist-linked smartlink", "subdermal deck port"],
    forbidden: [
      "imperial gold", "gold crown", "keg", "fermented", "fire-water", "tribal",
      "winters", "wilderness and sky", "ryo", "scrap scrip", "sun credit", "pixel",
      "boiler-year", "grave-silver", "sovereign", "void-tithe", "mana-shard",
      "ichor-token", "render-token", "harvests", "dust-year", "crypt-winter",
    ],
  },
  Steampunk: {
    style: "Steampunk",
    currencyToken: "brass-note",
    currencyLabel: "brass-notes",
    formatCurrency: (amount) => `${amount} brass-notes`,
    consumables: [
      "vial of aether fuel, flash powder, and clockwork salve",
      "boiler tonic, gasket grease, and a tin of soot lozenges",
    ],
    marks: ["rivet-scars along the knuckles", "pressure-tattoo of a guild cog"],
    scars: ["steam-scald under the cuff", "gear-tooth nick across the brow"],
    ageUnit: "boiler-years",
    formatAge: (count) => `${count} boiler-years`,
    metaphorDomain: "pressure, gear-teeth, and escaping steam",
    ...lines(
      "pressure, gear-teeth, and escaping steam",
      "Measured workshop tenor, each phrase tapped out like a gauge being read.",
      "Bright, metallic, and a little too loud, as if spoken over a living engine.",
    ),
    clothing: [
      "riveted leather apron and aged brass fittings",
      "copper-piped waistcoat over oil-dark canvas",
    ],
    utility: ["pressure gauge, oil can, and a soldering torch", "spring calipers, spare gasket, and a winding key"],
    relics: ["perpetual-motion spring-core", "master maker's brass caliper"],
    foci: ["brass monocle sight", "aether-valve key"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "tribal", "keg", "fire-water",
      "grave-silver", "void-tithe", "mana-shard", "ichor-token", "render-token",
      "harvests", "dust-year", "sovereign", "crypt-winter",
    ],
  },
  "8-Bit Retro RPG": {
    style: "8-Bit Retro RPG",
    currencyToken: "pixel",
    currencyLabel: "coins and pixels",
    formatCurrency: (amount) => `${amount} coins and ${amount % 8} pixels`,
    consumables: [
      "red hp vial, mana cartridge, and an extra-life token",
      "save-point candy, ether chip, and a bottled 1-continue",
    ],
    marks: ["dithered birthmark in primary colors", "sprite-outline birthmark that never smooths"],
    scars: ["checkpoint scar in hard square pixels", "palette-swap burn on the cheek"],
    ageUnit: "loops",
    formatAge: (count) => `${count} loops`,
    metaphorDomain: "levels, checkpoints, and limited lives",
    ...lines(
      "levels, checkpoints, and limited lives",
      "Chiptune-bright voice, short phrases, no anti-aliased asides.",
      "Menu-screen diction: selectable, repeatable, and never painterly.",
    ),
    clothing: [
      "flat-shaded tunic in primary blocks of color",
      "cape of solid pixels with a two-frame flutter",
    ],
    utility: ["save crystal, keycard, and a tile map", "bomb pouch, returning disc, and a spare life pip"],
    relics: ["glitched boss-core", "unfinished cartridge of a lost level"],
    foci: ["8-bit wand sprite", "cursor sword that blinks on a timer"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal", "keg",
      "fire-water", "void-tithe", "mana-shard", "ichor-token", "render-token",
      "harvests", "dust-year", "sovereign", "crypt-winter", "brass-note",
    ],
  },
  "High Fantasy": {
    style: "High Fantasy",
    currencyToken: "gold crown",
    currencyLabel: "Imperial Gold Crowns",
    formatCurrency: (amount) => `${amount} Imperial Gold Crowns`,
    consumables: [
      "solar draught, sanctified wine, and a balm of restitution",
      "elven waybread, sunwine, and three labeled healing vials",
    ],
    marks: ["sun-metal filigree at the temples", "constellation brand of a knightly order"],
    scars: ["honorable lance scar across the brow", "clean sword-line on the sword arm"],
    ageUnit: "winters",
    formatAge: (count) => `${count} winters`,
    metaphorDomain: "oaths, banners, and starlit roads",
    ...lines(
      "oaths, banners, and starlit roads",
      "Banner-clear baritone, formal enough for a court and plain enough for a camp.",
      "Storyteller cadence, each image hung on an oath rather than a machine.",
    ),
    clothing: [
      "embroidered tabard over polished mail",
      "travel cloak lined with heraldic silk",
    ],
    utility: ["questing cord, sun-seal, and a trail map case", "whetstone, prayer beads, and a waterskin"],
    relics: ["splinter of the first sun-altar", "signet of a fallen banner-house"],
    foci: ["gilded signet focus", "sun-metal prayer clasp"],
    forbidden: [
      "credchip", "ryo", "scrap scrip", "sun credit", "pixel", "stim patch",
      "med-gel", "boiler-year", "grave-silver", "tribal", "keg", "fire-water",
      "void-tithe", "mana-shard", "ichor-token", "render-token", "harvests",
      "dust-year", "sovereign", "crypt-winter", "brass-note", "subdermal",
    ],
  },
  "Cosmic Horror": {
    style: "Cosmic Horror",
    currencyToken: "void-tithe",
    currencyLabel: "void-tithes",
    formatCurrency: (amount) => `${amount} void-tithes`,
    consumables: [
      "vial of quasar dust, void draught, and black-salt tablets",
      "eclipse tincture, star-ash, and a phial of silent water",
    ],
    marks: ["star-burn that hurts to count", "orbit-brand that moves when unobserved"],
    scars: ["geometry scar along the collarbone", "vacuum-kiss along the throat"],
    ageUnit: "orbits",
    formatAge: (count) => `${count} orbits`,
    metaphorDomain: "wrong angles, night tides, and unnamed stars",
    ...lines(
      "wrong angles, night tides, and unnamed stars",
      "Too-even voice, as if something behind the teeth were counting.",
      "Whisper that arrives a fraction late, like light from a dead star.",
    ),
    clothing: [
      "constellation shroud and void-glass beads",
      "nebula-silk wrap that sheds a little dark",
    ],
    utility: ["star chart, void-sand hourglass, and an obsidian sextant", "black-salt case, eclipse lens, and a lead tablet"],
    relics: ["fragment of a dead moon", "meteor shard that hums in vacuum"],
    foci: ["void-glass lens", "orbit needle"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "brass-note", "harvests", "render-token", "ichor-token",
      "mana-shard", "sovereign", "dust-year", "crypt-winter",
    ],
  },
  "Samurai Era": {
    style: "Samurai Era",
    currencyToken: "ryo",
    currencyLabel: "ryo and mon",
    formatCurrency: (amount) => `${amount} ryo and ${amount % 16} mon`,
    consumables: [
      "rice wine, lotus salve, and restorative ginger tonic",
      "pickled plum, barley ration, and a stoppered flask of tea",
    ],
    marks: ["irezumi wave across the shoulder", "clan mon branded at the nape"],
    scars: ["sword-kiss scar on the forearm", "arrow-crease along the ribs, neatly closed"],
    ageUnit: "years",
    formatAge: (count) => `${count} years`,
    metaphorDomain: "the blade, the tide, and the unbent pine",
    ...lines(
      "the blade, the tide, and the unbent pine",
      "Low, sparing voice; courtesy first, steel only when the sentence requires it.",
      "Quiet court diction with the patience of someone who has waited out a siege.",
    ),
    clothing: [
      "indigo kosode under lacquered lamellar",
      "road-worn haori over a wrapped sash",
    ],
    utility: ["whetstone, ink stone, and a tea kit", "calligraphy brush, cord, and a folded map of post roads"],
    relics: ["ancestral tsuba", "charred fragment of a lord's war fan"],
    foci: ["folded-iron tsuba", "prayer bead of carved boxwood"],
    forbidden: [
      "credchip", "imperial gold", "winters", "scrap scrip", "sun credit", "pixel",
      "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal", "keg",
      "fire-water", "void-tithe", "harvests", "render-token", "ichor-token",
      "mana-shard", "sovereign", "dust-year", "crypt-winter", "brass-note", "subdermal",
    ],
  },
  "Post-Apocalyptic": {
    style: "Post-Apocalyptic",
    currencyToken: "scrap scrip",
    currencyLabel: "scrap scrip",
    formatCurrency: (amount) => `${amount} scrap scrip`,
    consumables: [
      "rad-chems, purified water, and ash-jerky",
      "filter tablets, iodine drops, and a dented ration tin",
    ],
    marks: ["geiger brand on the wrist", "barcode scar from a quarantine gate"],
    scars: ["shrapnel pucker along the ribs", "sun-blister map across the shoulders"],
    ageUnit: "dust-years",
    formatAge: (count) => `${count} dust-years`,
    metaphorDomain: "rust, thirst, and the dead highway",
    ...lines(
      "rust, thirst, and the dead highway",
      "Dry, economical voice, every word spent like clean water.",
      "Rasping roadside mutter, practical and never ornamental.",
    ),
    clothing: [
      "patched hazard canvas and tire-tread wraps",
      "scavenged duster lined with reflector scraps",
    ],
    utility: ["geiger counter, filter mask, and a pry bar", "siphon hose, iodine, and a coil of salvage wire"],
    relics: ["pre-flare dog tag", "sealed can whose label burned off"],
    foci: ["cracked dosimeter", "road-shrine bottle of dust"],
    forbidden: [
      "credchip", "imperial gold", "gold crown", "winters", "ryo", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "void-tithe", "harvests", "render-token", "ichor-token",
      "mana-shard", "sovereign", "crypt-winter", "brass-note",
    ],
  },
  "Eldritch Arcane": {
    style: "Eldritch Arcane",
    currencyToken: "mana-shard",
    currencyLabel: "mana-shards",
    formatCurrency: (amount) => `${amount} mana-shards`,
    consumables: [
      "astral ink, ward chalk, and a mana philter",
      "true-name tea, silver dust, and a vial of borrowed dawn",
    ],
    marks: ["moving sigil-brand on the palm", "glyph tattoo that rearranges when read"],
    scars: ["ink stain that crawls when observed", "circle-burn where a ward closed late"],
    ageUnit: "vigils",
    formatAge: (count) => `${count} vigils`,
    metaphorDomain: "circles, true names, and borrowed light",
    ...lines(
      "circles, true names, and borrowed light",
      "Librarian's murmur, exact, as if a mispronounced word might answer.",
      "Cool academic tone with one syllable always held back.",
    ),
    clothing: [
      "ward-embroidered scholar robes",
      "ink-stained sleeves under a sigil-stitched mantle",
    ],
    utility: ["chalk, silver needle, and a name-ledger", "sealing wax, geometry compass, and spare vellum"],
    relics: ["sealed true-name slip", "cracked astrolabe of a banned college"],
    foci: ["prism of borrowed light", "wand of bound silver wire"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "void-tithe", "harvests", "render-token", "ichor-token",
      "sovereign", "dust-year", "crypt-winter", "brass-note", "subdermal",
    ],
  },
  "Victorian Gothic": {
    style: "Victorian Gothic",
    currencyToken: "sovereign",
    currencyLabel: "sovereigns",
    formatCurrency: (amount) => `${amount} sovereigns`,
    consumables: [
      "laudanum drops, smelling salts, and black tea",
      "peppermint cordial, sealed biscuits, and a phial of chloral",
    ],
    marks: ["cameo-shaped scar at the throat", "ink callus from too many condolence letters"],
    scars: ["corset-bite along the ribs", "carriage-whip line, discreetly powdered"],
    ageUnit: "years of the reign",
    formatAge: (count) => `${count} years of the reign`,
    metaphorDomain: "gaslight, fog, and locked drawers",
    ...lines(
      "gaslight, fog, and locked drawers",
      "Drawing-room diction, polite until the latch clicks.",
      "Soft, educated, and slightly too calm for the subject at hand.",
    ),
    clothing: [
      "mourning silk and whalebone",
      "frock coat, gloves, and a veil pinned for the street",
    ],
    utility: ["calling cards, latchkey, and a pocket watch", "notebook, sealing stamp, and a folded black umbrella"],
    relics: ["sealed mourning locket", "unsigned will in a ribbon"],
    foci: ["jet mourning brooch", "locket that will not warm"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "void-tithe", "harvests", "render-token", "ichor-token",
      "mana-shard", "dust-year", "crypt-winter", "brass-note", "subdermal",
    ],
  },
  BioMechanical: {
    style: "BioMechanical",
    currencyToken: "ichor-token",
    currencyLabel: "ichor-tokens",
    formatCurrency: (amount) => `${amount} ichor-tokens`,
    consumables: [
      "nutrient slurry, clotting serum, and growth catalyst",
      "marrow paste, antiseptic ichor, and a spare tendon spool",
    ],
    marks: ["graft seam along the spine", "chitin port where a tool used to dock"],
    scars: ["chitin split that grew back wrong", "keloid ridge in the shape of a removed organ"],
    ageUnit: "molts",
    formatAge: (count) => `${count} molts`,
    metaphorDomain: "pulse, marrow, and the machine that grew them",
    ...lines(
      "pulse, marrow, and the machine that grew them",
      "Wet, close voice with a soft mechanical click under the breath.",
      "Clinical and organic at once, as if a surgeon were narrating their own pulse.",
    ),
    clothing: [
      "living carapace and tendon-weave",
      "grown harness of cartilage and copper-free filament",
    ],
    utility: ["serum syringe, bone wrench, and a suture spool", "clotting powder, graft clamp, and a sterile pouch"],
    relics: ["still-warm graft heart", "seed-organ in a glass rib"],
    foci: ["nerve-clamp focus", "living stylus of cartilage"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "sovereign", "void-tithe", "mana-shard", "render-token",
      "harvests", "brass-note", "dust-year", "crypt-winter", "subdermal",
    ],
  },
  "1980s 3D Render": {
    style: "1980s 3D Render",
    currencyToken: "render-token",
    currencyLabel: "render-tokens",
    formatCurrency: (amount) => `${amount} render-tokens`,
    consumables: [
      "wireframe soda, low-poly ration bar, and CRT coolant",
      "demo-disk soda, phosphor mint, and a can of vertex grease",
    ],
    marks: ["facet scar that catches specular highlights", "untextured patch on the cheek"],
    scars: ["checkerboard burn on the palm", "scanline welt across the brow"],
    ageUnit: "render-years",
    formatAge: (count) => `${count} render-years`,
    metaphorDomain: "polygons, scanlines, and the vanishing point",
    ...lines(
      "polygons, scanlines, and the vanishing point",
      "Synthesized voice, slightly late, with hard edges on every vowel.",
      "Demo-reel narration: enthusiastic, geometric, and never photoreal.",
    ),
    clothing: [
      "flat-shaded jacket with hard specular highlights",
      "chrome visor and a jacket mapped with a single gradient",
    ],
    utility: ["trackball, CRT screwdriver, and a demo disk", "vertex calipers, spare ribbon cable, and a light pen"],
    relics: ["master demo disk with no label", "unshaded trophy from a lost graphics show"],
    foci: ["low-poly crystal", "glowing wireframe orb"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "sun credit",
      "pixel", "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal",
      "keg", "fire-water", "sovereign", "void-tithe", "mana-shard", "ichor-token",
      "harvests", "brass-note", "dust-year", "crypt-winter", "subdermal",
    ],
  },
  "Solarpunk Utopia": {
    style: "Solarpunk Utopia",
    currencyToken: "sun credit",
    currencyLabel: "sun credits and seed-credits",
    formatCurrency: (amount) => `${amount} sun credits and ${amount % 12} seed-credits`,
    consumables: [
      "algae broth, pollen salve, and sun-tea",
      "kelp cake, citrus electrolyte, and a pressed herb poultice",
    ],
    marks: ["chlorophyll tattoo along the forearm", "solar-filament inlay at the wrist"],
    scars: ["greenhouse callus on the palms", "vine-scratch healed in a pale green line"],
    ageUnit: "harvests",
    formatAge: (count) => `${count} harvests`,
    metaphorDomain: "canopies, water circuits, and shared light",
    ...lines(
      "canopies, water circuits, and shared light",
      "Warm, unhurried voice, as if there is time to pass the watering can.",
      "Clear communal tone, practical about soil and never about conquest.",
    ),
    clothing: [
      "hemp-weave and living solar cloth",
      "greenhouse linen with a cloak of seeded panels",
    ],
    utility: ["seed-vault key, pruning knife, and a water meter", "soil probe, pollen brush, and a folded shade sail"],
    relics: ["first-harvest seed case", "glass vial of the original aquifer"],
    foci: ["living-glass lens", "seeded clasp that tracks the sun"],
    forbidden: [
      "credchip", "imperial gold", "winters", "ryo", "scrap scrip", "pixel",
      "stim patch", "med-gel", "boiler-year", "grave-silver", "tribal", "keg",
      "fire-water", "sovereign", "void-tithe", "mana-shard", "ichor-token",
      "render-token", "brass-note", "dust-year", "crypt-winter", "subdermal",
    ],
  },
};

export function genreFlavorFor(style?: string | null): GenreFlavor {
  return FLAVORS[canonicalizeSheetStyle(style)];
}

export function listGenreFlavors(): readonly GenreFlavor[] {
  return CANONICAL_SHEET_STYLES.map((style) => FLAVORS[style]);
}

export function pickSeeded<T>(items: readonly T[], seed: number): T {
  if (items.length === 0) throw new Error("empty flavor list");
  const index = Math.abs(seed) % items.length;
  return items[index] as T;
}

export function formatGenreAge(style: string | null | undefined, count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  return genreFlavorFor(style).formatAge(safe);
}

export function genreFlavorGuidance(style?: string | null): string {
  const flavor = genreFlavorFor(style);
  return `Genre flavor lock (${flavor.style}): currency is ${flavor.currencyLabel}; consumables such as ${flavor.consumables[0]}; marks such as ${flavor.marks[0]}; age counted in ${flavor.ageUnit}; metaphors of ${flavor.metaphorDomain}; clothing and materials such as ${flavor.clothing[0]}. Do not borrow currency, elixirs, tattoos, age units, metaphor domains, or materials from any other Visual Codex genre.`;
}

/** Deterministic fallback text for flavor-bearing autofill ids. Null if the id is not a flavor field. */
export function genreFlavorValue(id: string, style: string | null | undefined, seed: number, name: string): string | null {
  const flavor = genreFlavorFor(style);
  const who = name.trim() || "the summoned wanderer";
  const amount = 40 + (Math.abs(seed) % 600);
  const age = 18 + (Math.abs(seed) % 80);
  switch (id) {
    case "overview.age":
      return flavor.formatAge(age);
    case "equipment.currency":
      return `${who} carries ${flavor.formatCurrency(amount)}, counted twice and kept where a thief checks last.`;
    case "equipment.consumables":
      return `${pickSeeded(flavor.consumables, seed)} — field stock for ${who}, replaced before it spoils, seizes, or loses its charge.`;
    case "equipment.relics":
      return `${pickSeeded(flavor.relics, seed)} — carried by ${who}, kept at the edge of use and never treated as a trinket.`;
    case "equipment.utilityTools":
      return `${pickSeeded(flavor.utility, seed)} — the working kit ${who} actually reaches for, maintained after every job.`;
    case "physical.marks":
      return `${pickSeeded(flavor.marks, seed)} on ${who}, readable at conversational distance and unmistakable up close.`;
    case "physical.scars":
      return `${pickSeeded(flavor.scars, seed)} on ${who}, healed enough to show care and fresh enough to show the lesson.`;
    case "physical.clothing":
      return `${pickSeeded(flavor.clothing, seed)}, cut for the work ${who} actually does.`;
    case "physical.voice":
      return pickSeeded(flavor.voice, seed);
    case "personality.speech":
      return pickSeeded(flavor.speech, seed);
    default:
      return null;
  }
}

export function bmiForStrength(strength: number): number {
  if (strength >= 22) return 38;
  if (strength >= 19) return 33;
  if (strength >= 16) return 28;
  if (strength >= 13) return 24;
  if (strength >= 10) return 21;
  return 18;
}

export function heightToInches(height: string): number | null {
  const match = (height || "").toLowerCase().match(/(\d+(?:\.\d+)?)\s*(?:ft|feet|')\s*(\d+(?:\.\d+)?)?\s*(?:in|inches|")?/);
  if (!match) return null;
  const inches = parseFloat(match[1]) * 12 + (match[2] ? parseFloat(match[2]) : 0);
  return Number.isFinite(inches) && inches > 0 ? inches : null;
}

export function weightLbsFromLabel(weight: string): number | null {
  const match = (weight || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(tons?|lbs?|pounds?|kg)?/i);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (!Number.isFinite(value)) return null;
  if (/ton/i.test(match[2] || "")) return value * 2000;
  if (/kg/i.test(match[2] || "")) return value * 2.205;
  return value;
}

/**
 * Inclusive pound band for a rolled body.
 * Tiny kin (race max <= 45 lbs) and heavy chassis (race min >= 350 lbs) stay
 * inside the race envelope. Human-scale bodies with STR >= 16 may exceed a
 * too-light race cap so a juggernaut is not left at an unexplained 150 lbs.
 */
export function bodyWeightBand(input: {
  height: string;
  strength: number;
  raceMinLbs: number;
  raceMaxLbs: number;
}): { minLbs: number; maxLbs: number } {
  const raceMin = Math.round(input.raceMinLbs);
  const raceMax = Math.max(raceMin, Math.round(input.raceMaxLbs));
  if (raceMax <= 45 || raceMin >= 350) return { minLbs: raceMin, maxLbs: raceMax };
  const inches = heightToInches(input.height);
  if (inches === null) return { minLbs: raceMin, maxLbs: raceMax };
  const target = Math.round((inches * inches * bmiForStrength(input.strength)) / 703);
  if (input.strength >= 16 && target > raceMax) {
    const minLbs = Math.max(raceMin, Math.round(target * 0.92));
    const maxLbs = Math.max(minLbs, Math.round(target * 1.06));
    return { minLbs, maxLbs };
  }
  if (target < raceMin) return { minLbs: raceMin, maxLbs: raceMax };
  const minLbs = Math.max(raceMin, target - 8);
  const maxLbs = Math.max(minLbs, Math.min(raceMax, target + 8));
  return { minLbs, maxLbs };
}

export function targetWeightLbs(heightFt: number, strength: number): number {
  const inches = Math.round(heightFt * 12);
  if (inches <= 0) return 0;
  return Math.round((inches * inches * bmiForStrength(strength)) / 703);
}

export function describeBuildForMass(raceBuild: string, strength: number, weightLbs: number): string {
  if (strength < 18 || weightLbs < 190) return raceBuild;
  if (/massive|colossal|gigantic|hulking|juggernaut|heavy hydraulic|dense muscle|chassis/i.test(raceBuild)) {
    return raceBuild;
  }
  return `Heavy juggernaut mass under the frame: ${raceBuild}`;
}
