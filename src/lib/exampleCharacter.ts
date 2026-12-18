import type { SheetPreset } from "../types";

/**
 * Preloaded example (WorldSmith-inspired): one polished character a new
 * user can load instantly, no AI call, to see what a finished sheet
 * looks like. Built through buildQuickPresetSheet so every section is
 * populated and consistency-repaired like any preset.
 */
export const EXAMPLE_CHARACTER: SheetPreset = {
  name: "Example — Mara Voss, the Oathbound Cartographer",
  style: "Gothic Dark Fantasy",
  category: "Example",
  charName: "Mara Voss",
  charClass: "Oathbound Cartographer / Relic Hunter",
  lore: "Mara Voss maps places that refuse to stay mapped: drowned chapels that surface on moonless nights, roads that lengthen when the guilty walk them, and the ash-choked border where her brother's regiment vanished without a single body. Sworn to the Order of the Fractured Veil after surviving the night the wards failed, she carries a brass compass that points toward broken promises instead of north, and every chart she finishes costs her one memory of home. She is not searching for treasure. She is searching for the exact coordinate where the world went wrong, so she can stand there and make it answer.",
  items: "Oathbound Surveyor's Blade,Brass Compass of Broken Promises,Warded Traveling Cloak,Field Journal Bound in Dark Leather,Three Healing Draughts,Silvered Lockpicks,Storm Lantern,Relic Fragment in Consecrated Cloth",
};
