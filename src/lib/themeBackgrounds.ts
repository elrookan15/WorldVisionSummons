import { canonicalizeSheetStyle } from "./themeMap";

/**
 * Jonathan's rule: the generated final image background must match the
 * selected Theme Engine unless the user explicitly instructs otherwise.
 * Scenes vary deterministically by seed text (character name/lore) so
 * rerolls and different characters do not all share one backdrop.
 */
const THEME_SCENES: Record<string, string[]> = {
  "Gothic Dark Fantasy": [
    "a fog-drowned cathedral close with cracked gargoyles, guttering braziers, and distant mourners in black veils as background figures",
    "a moonlit ossuary courtyard of leaning gravestones and iron gates, crows scattering over a ruined chapel",
    "a torchlit crypt stair descending into darkness, bone niches and cold mist curling around the subject's boots",
    "a rain-slick gothic village square under a leaning bell tower, shuttered windows glowing like watching eyes",
  ],
  Cyberpunk: [
    "a rain-slick neon alley in a megacity sprawl, holographic signage reflecting in puddles, distant augmented pedestrians as background figures",
    "a rooftop above a chrome-and-neon skyline, drone traffic lanes and corporate towers burning magenta and cyan",
    "a crowded night market of chrome stalls and steam, cybernetic vendors and couriers moving through neon haze",
    "a flooded underpass of graffiti, cables, and vending machines glowing against wet concrete",
  ],
  Steampunk: [
    "a brass-and-rivet airship dock at gaslight dusk, dockworkers and engineers as background figures among cranes and steam vents",
    "a Victorian-industrial foundry floor of gears, pressure gauges, and furnace glow",
    "a clockwork train station concourse with aether locomotives, porters, and travelers in brass-buttoned coats",
    "a riveted copper observatory terrace above a soot-and-gaslight cityscape",
  ],
  "8-Bit Retro RPG": [
    "an authentic 8-bit pixel-art background: a tile-based retro RPG village with pixel houses, a pixel well, and small NPC sprites as background figures, 16-color palette, crisp square pixels everywhere",
    "an 8-bit pixel-art dungeon chamber background with tile-based stone walls, pixel torches, treasure chest sprites, and tiny pixel monsters as background figures",
    "an 8-bit pixel-art overworld background of tile-based grass, pixel trees, a pixel castle on the horizon, and wandering NPC sprites, limited retro palette",
    "an 8-bit pixel-art battle background: side-view arena tiles, pixel mountains and clouds, enemy sprites waiting at a distance, chunky black outlines",
  ],
  "High Fantasy": [
    "a sunlit marble terrace above a radiant elven city, banners, floating mana motes, and robed courtiers as background figures",
    "a golden-hour meadow before a white-stone castle, heraldic pennants and distant knights on patrol",
    "an ancient forest glade of towering silver trees, shafts of celestial light, and deer watching from the treeline",
    "a crystal palace balcony over cloud seas and floating islands at dawn",
  ],
  "Cosmic Horror": [
    "a cyclopean basalt shore under a bruised ultraviolet sky, non-Euclidean monoliths and a black sea that reflects the wrong stars",
    "a decaying coastal village of leaning houses and fog, tiny lantern-bearing figures who never quite face the viewer",
    "an impossible observatory interior of brass orreries and windows opening onto abyssal void",
    "a drowned temple stair descending into green-black water beneath a too-large moon",
  ],
  "Samurai Era": [
    "a samurai battlefield at dusk: ashigaru spearmen and war banners as distant background figures, smoke over a trampled field, a castle keep on the hill",
    "a quiet samurai-era village street at dawn, wooden machiya houses, villagers and a traveling monk as background figures, mountains in mist",
    "a bamboo grove path in morning mist, falling cherry blossoms, a distant torii gate and a lone shrine maiden as a background figure",
    "a castle town moat and stone walls under a red setting sun, samurai patrols crossing a wooden bridge in the distance",
    "a riverside battlefield camp with war tents, tethered horses, and ashigaru preparing for dawn in the background",
    "a terraced rice-field landscape below a mountain fortress, farmers and a wandering ronin as small background figures",
  ],
  "Post-Apocalyptic": [
    "an irradiated ash-dune highway of rusted vehicle husks, a scavenger caravan as distant background figures under a scorched sky",
    "a ruined city intersection reclaimed by weeds, collapsed signage, and a fortified market of scrap stalls",
    "a dust-storm settlement of corrugated shelters and water towers, masked traders moving through the haze",
    "a cracked reservoir bed with a beached ship hull and vultures circling thermal columns",
  ],
  "Eldritch Arcane": [
    "an amethyst void observatory of levitating runic shards and astral mist, robed acolytes as distant background figures",
    "a floating library of impossible staircases, glowing glyphs, and books drifting like slow birds",
    "a ritual circle on a shattered moonlit plateau, violet leyline fire tracing cracks in the stone",
    "a cathedral of dark crystal and starlight, eclipse halo burning behind the spires",
  ],
  "Victorian Gothic": [
    "a foggy Victorian London cobblestone alley under gaslamps, top-hatted passersby and a hansom cab as background figures",
    "a wrought-iron cemetery gate and mourning angels in twilight fog, ravens on the headstones",
    "a grand decaying manor hall with candelabra, portraits, and a staircase vanishing into shadow",
    "a rain-dark Thames embankment with iron bridges, factory chimneys, and gaslight reflections",
  ],
  BioMechanical: [
    "a ribbed biosteel hive chamber of synthetic flesh and arterial conduits, biomechanical sentinels as distant background figures",
    "a ceremonial gold-and-chitin throne hall grown rather than built, pulsing crimson light in the walls",
    "a flooded biomechanical canyon of exoskeleton arches and glowing capillary rivers",
    "an organic docking bay where living ships breathe against titanium ribs",
  ],
  "1980s 3D Render": [
    "an early-CGI wireframe landscape background: phosphor lime grid terrain, royal blue polygon mountains, chrome spheres, and a purple raytraced sky",
    "a 1980s CGI workstation scene of wireframe pyramids, checkerboard floor, and floating chrome torus shapes",
    "a retro raytraced corridor of beveled polygons, vector grid walls, and cathode-glow horizon",
    "a synth-purple vector cityscape of wireframe towers over a perspective grid plain",
  ],
  "Solarpunk Utopia": [
    "a sunlit living-architecture terrace of alabaster and jade foliage, solar glass canopies, and citizens tending rooftop gardens as background figures",
    "a terraced solar biome valley with wind turbines, crystal greenhouses, and a river of clean light",
    "a canopy-level walkway through a verdant arcology, dappled golden light and hanging gardens",
    "a dawn plaza of solar amber glass and living trees, market stalls and children chasing light motes",
  ],
};

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const EXPLICIT_BACKGROUND =
  /\b(background|backdrop|setting|scene|environment|surroundings|in front of|standing in|standing on|placed in|put (?:him|her|them|the character) in|location:|no other people|plain background|blank background|studio background)\b/i;

export function hasExplicitBackgroundInstruction(text?: string | null): boolean {
  return Boolean(text && EXPLICIT_BACKGROUND.test(text));
}

export function themeBackgroundScene(style?: string | null, seedText = ""): string {
  const canonical = canonicalizeSheetStyle(style);
  const scenes = THEME_SCENES[canonical] ?? THEME_SCENES["Gothic Dark Fantasy"];
  return scenes[hashSeed(`${canonical}|${seedText}`) % scenes.length];
}

export function themeBackgroundDirective(style?: string | null, seedText = ""): string {
  const canonical = canonicalizeSheetStyle(style);
  return `Background (Theme Engine: ${canonical}): ${themeBackgroundScene(canonical, seedText)}. The background must match the selected ${canonical} theme, with environment, props, lighting, and any background figures all native to that world; never a plain studio backdrop or a mismatched genre setting.`;
}

export function backgroundDirectiveForInstruction(
  style: string | null | undefined,
  seedText: string,
  userInstruction?: string | null,
): string {
  if (hasExplicitBackgroundInstruction(userInstruction)) {
    return `User background instruction overrides the Theme Engine default: ${String(userInstruction).trim()}`;
  }
  return themeBackgroundDirective(style, seedText);
}
