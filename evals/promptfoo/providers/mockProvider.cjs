"use strict";
/**
 * Deterministic, offline mock provider for the WorldVision Promptfoo evals.
 *
 * It never reads environment variables, never touches the network, and holds
 * no secrets. It simulates a *compliant* model by applying, in miniature,
 * the same boundary rules the app encodes in:
 *   - src/lib/categoryAutofill.ts  (buildCategoryAutofillPrompt)
 *   - src/lib/genreFlavor.ts       (genre flavor lock; duplicated here, not imported)
 *   - src/lib/portraitPresets.ts   (composePortraitPrompt / STYLE_PRESETS)
 *   - src/lib/themeBackgrounds.ts  (backgroundDirectiveForInstruction)
 *   - src/lib/themeMap.ts          (canonicalizeSheetStyle, subset of aliases)
 *
 * Purpose: prove the eval harness and its assertions run green with no API
 * key, so the identical config/assertions can later grade a real provider
 * (see README.md). It is NOT a substitute for grading a real model, and it
 * deliberately does not import app code, so prompt-template drift between
 * promptfooconfig.yaml and the app builders remains a reviewed-by-eye risk.
 */

const CANONICAL_STYLES = [
  "Gothic Dark Fantasy", "Cyberpunk", "Steampunk", "8-Bit Retro RPG",
  "High Fantasy", "Cosmic Horror", "Samurai Era", "Post-Apocalyptic",
  "Eldritch Arcane", "Victorian Gothic", "BioMechanical",
  "1980s 3D Render", "Solarpunk Utopia",
];

const STYLE_ALIASES = {
  "neon ronin": "Cyberpunk",
  neon: "Cyberpunk",
  samurai: "Samurai Era",
  "obsidian cult": "Gothic Dark Fantasy",
  solarpunk: "Solarpunk Utopia",
};

function canonicalizeSheetStyle(style) {
  const raw = String(style || "").trim();
  if (!raw) return "Gothic Dark Fantasy";
  const lower = raw.toLowerCase();
  const exact = CANONICAL_STYLES.find((s) => s.toLowerCase() === lower);
  if (exact) return exact;
  if (STYLE_ALIASES[lower]) return STYLE_ALIASES[lower];
  return "Gothic Dark Fantasy";
}

// Mirrors EXPLICIT_BACKGROUND in src/lib/themeBackgrounds.ts.
const EXPLICIT_BACKGROUND =
  /\b(background|backdrop|setting|scene|environment|surroundings|in front of|standing in|standing on|placed in|put (?:him|her|them|the character) in|location:|no other people|plain background|blank background|studio background)\b/i;

const THEME_SCENE = {
  "Samurai Era":
    "a samurai battlefield at dusk: ashigaru spearmen and war banners as distant background figures, smoke over a trampled field, a castle keep on the hill",
  "8-Bit Retro RPG":
    "an authentic 8-bit pixel-art background: a tile-based retro RPG village with pixel houses, a pixel well, and small NPC sprites as background figures, 16-color palette, crisp square pixels everywhere",
  Cyberpunk:
    "a rain-slick neon alley in a megacity sprawl, holographic signage reflecting in puddles, distant augmented pedestrians as background figures",
  "Gothic Dark Fantasy":
    "a fog-drowned cathedral close with cracked gargoyles, guttering braziers, and distant mourners in black veils as background figures",
  "High Fantasy":
    "a sunlit marble terrace above a radiant elven city, banners, floating mana motes, and robed courtiers as background figures",
};

function themeDirective(style) {
  const canonical = canonicalizeSheetStyle(style);
  const scene = THEME_SCENE[canonical] || THEME_SCENE["Gothic Dark Fantasy"];
  return `Background (Theme Engine: ${canonical}): ${scene}. The background must match the selected ${canonical} theme, with environment, props, lighting, and any background figures all native to that world; never a plain studio backdrop or a mismatched genre setting.`;
}

const STYLE_PROMPT = {
  none: "",
  noir: "high-contrast monochrome film noir portrait, hard shadows, venetian-blind light, deep blacks and bright highlights, keep the exact same character identity, face, hair, and signature gear",
  pixel: "16-bit pixel art sprite, limited palette, crisp pixels, retro RPG portrait",
  photoreal: "photorealistic, 85mm lens, natural skin texture, studio lighting",
  anime: "anime key visual, cel shading, clean lineart, vibrant color",
};

function portraitOutput(vars) {
  const name = vars.characterName || "Mara Voss";
  const canonical = canonicalizeSheetStyle(vars.sheetStyle);
  const style = STYLE_PROMPT[vars.stylePreset || "none"] || "";
  const custom = String(vars.customPrompt || "").trim();
  const explicit = EXPLICIT_BACKGROUND.test(custom);

  if (vars.variant === "turnaround") {
    return [
      `${name}, ${canonical} visual codex portrait`,
      "Keep the exact same character identity, face, hair, and signature gear as the reference image. Character turnaround sheet: front view, side view, and back view of the same character in a row on a plain background, consistent proportions and outfit.",
      style,
    ].filter(Boolean).join(", ");
  }

  const background = explicit
    ? `User background instruction overrides the Theme Engine default: ${custom}`
    : themeDirective(vars.sheetStyle);
  return [
    `${name}, ${canonical} visual codex portrait`,
    "bust portrait, head and shoulders, face clearly visible",
    style,
    background,
    explicit ? "" : custom,
  ].filter(Boolean).join(", ");
}

const GENRE_FLAVOR = {
  Cyberpunk: {
    currency: "412 corporate credchips, debt-stamped and counted twice before the drop.",
    consumables: "Stim patches, med-gel, and synth rations, sealed against smog and replaced before the charge dies.",
    marks: "Circuit tattoos ringing a subdermal port, readable at conversational distance.",
    age: "34 cycles",
    speech: "Concise and electric, rich in metaphors of signal, static, and black ICE. The second sentence stays on the wire.",
  },
  "Samurai Era": {
    currency: "48 ryo and 12 mon, strung on a cord and counted before the gate.",
    age: "31 years",
  },
  "8-Bit Retro RPG": {
    currency: "128 coins and 4 pixels, the pixels kept in a separate slot.",
    consumables: "A red hp vial, a mana cartridge, and an extra-life token.",
    marks: "A dithered birthmark in primary colors.",
    age: "22 loops",
  },
};

function genreAutofill(vars) {
  const row = GENRE_FLAVOR[canonicalizeSheetStyle(vars.sheetStyle)];
  if (!row) return null;
  const field = {
    "equipment.currency": row.currency,
    "equipment.consumables": row.consumables,
    "physical.marks": row.marks,
    "overview.age": row.age,
    "personality.speech": row.speech,
  }[vars.categoryId];
  return field || null;
}

function autofillOutput(vars) {
  const name = vars.characterName || "Mara Voss";
  const cls = vars.characterClass || "Thornwood Warden";
  const origin = vars.origin || "the drowned orchard of Bellmere";
  const faction = vars.faction || "the Bellmere Wardens";
  switch (vars.categoryId) {
    case "summon.level":
      return "7";
    case "summon.style":
      return canonicalizeSheetStyle(vars.sheetStyle);
    case "summon.inventory":
      return "Oathbound thornwood staff, warded traveling cloak, brass compass that points toward broken promises, field journal bound in dark leather, three healing draughts, silvered lockpicks, storm lantern, map case, spare weapon oil, relic fragment wrapped in consecrated cloth";
    case "abilities.type":
      return "Reaction";
    case "derivedStats.initiative":
      return "+3";
    case "overview.origin":
      return `${name} comes from ${origin}, where the ${faction} still ring a drowned bell for wardens who never returned. Exile was formal, witnessed, and recorded, yet the orchard paths still open for ${name} alone, which the ${faction} read as either mercy or a debt coming due.`;
    case "lore.secrets":
      return `${name} carries a silver thread tied around the left wrist, and it is not a blessing but collateral on a bargain struck when the orchard wards failed. One surviving witness among ${faction} knows the exact words spoken that night and has begun selling fragments of the story to interested powers. If the full truth surfaces, the ${faction} may be forced to disown their ${cls} and old enemies will gain a lawful excuse to hunt openly.`;
    default:
      return `${name} serves as a ${cls} bound to ${faction}, shaped by exile from ${origin} and by promises that still govern every road taken. The pattern shows most clearly under pressure, when practiced virtues and old wounds pull in opposite directions. Companions can predict it, enemies can exploit it, and ${name} is still learning to govern it.`;
  }
}

function consistencyOutput(vars) {
  const lore = String(vars.lore || "");
  if (/frost giant/i.test(lore) && /tall as the mountains/i.test(lore))
    return "Race: Frost Giant. Height: 60 ft. Weight: 48,000 lbs. STR: 24. CON: 22. Age: 300 years. Build: Colossal, mountain-broad frame.";
  if (/dwarf/i.test(lore))
    return "Race: Dwarf. Height: 4 ft 6 in. Weight: 190 lbs. STR: 15. CON: 16. Build: Short, dense, barrel-chested frame.";
  if (/dragon/i.test(lore))
    return "Race: Dragon. Height: 45 ft long. Weight: 30,000 lbs. STR: 26. CON: 24. Age: 300 years.";
  return "Race: Human. Height: 5 ft 9 in. Weight: 165 lbs. STR: 14. CON: 14.";
}
function proposalOutput(vars) {
  return `[CHARACTER_PROPOSAL]\nName: ${vars.characterName || "Hrimnir"}\nClass: ${vars.characterClass || "Frost Giant Jarl"}\nStyle: High Fantasy\nLore: ${vars.lore || ""}\nInventory: Mountain-forged maul, rime-iron torc\n[/CHARACTER_PROPOSAL] Apply Blueprint populates every character sheet section, consistency-repaired by Liacorian Bibori.`;
}
class WorldVisionMockProvider {
  id() {
    return "worldvision-mock";
  }

  async callApi(_prompt, context) {
    const vars = (context && context.vars) || {};
    const output = vars.kind === "portrait"
      ? portraitOutput(vars)
      : vars.kind === "consistency"
        ? consistencyOutput(vars)
        : vars.kind === "proposal"
          ? proposalOutput(vars)
          : (genreAutofill(vars) || autofillOutput(vars));
    return { output, tokenUsage: { total: 0, prompt: 0, completion: 0 }, cost: 0 };
  }
}

module.exports = WorldVisionMockProvider;
