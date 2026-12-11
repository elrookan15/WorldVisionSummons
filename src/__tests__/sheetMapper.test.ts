import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CharacterSheetData } from "../types";
import { classifyInventoryItems, mapGeneratedSheetToUi } from "../lib/sheetMapper";

function generatedSheet(): CharacterSheetData {
  return {
    character_data: {
      character_name: "Teasothwen",
      character_class: "Elven Vanguard / Heavy Brawler",
      character_lore:
        "A 6'9\" elven vanguard with long blonde braids and amber-orange glowing eyes. He wears a maroon hood and black mask.",
      inventory_items:
        "Starfall Reapers, Leather Crossed Harness, Blackened Steel Chassis with Crimson Arc-Runes, Blackened Leather Mask, Brass Spatial Calipers, Vial of Starlight Tears",
      sheet_style: "Gothic Dark Fantasy",
      physical_attributes: {
        height: "6'9\"",
        weight: "285 lbs",
        build: "Towering and heavily built",
        distinguishing_feature: "Crack-like facial scarring",
        race: "Elf",
        age: "244 years",
        gender: "Male (he/him)",
        eyes: "Amber-orange, glowing",
        hair: "Long blonde braids",
        skin: "Pale",
        scars: "Thin crack-like fissures across cheekbones and jaw",
        clothing: "Maroon hood, black mask, black plate with red linework",
        voice: "Low and measured",
        posture: "Frontline-ready",
      },
    },
    signature_attributes: {
      reputation: "Vanguard",
      vice: "Stubborn",
      virtue: "Loyalty",
      fear: "Erasure",
      obsession: "Geometry",
      tell: "Stillness",
      loyalty: "His twin",
      blind_spot: "Mercy",
      survival_instinct: "Hold ground",
      legacy_fear: "Forgetting",
    },
    rpg_stats: {
      core_attributes: { str: 17, dex: 12, con: 15, int: 14, wis: 12, cha: 10 },
      derived_stats: { hp: 75, ac: 16, initiative: "+1", speed: "30 ft", level: 5 },
      class_resource: { resource_type: "Charge", current_max: "20 / 20" },
      alignment_or_faction: "Shadowhand Twins",
      passive_skills: ["Spatial Perception +6"],
    },
    personal_quote: { text: "Hold.", attribution: "Teasothwen", tone_selected: "Epic" },
    visual_prompts: {
      step_2_hero_portrait: "Portrait",
      step_5_inventory_grid: "Inventory",
      step_6_map_thumbnail: "Map",
      step_8_composition_blueprint: {
        left_panel: "Portrait",
        right_detail_panels: [],
        lower_middle_grid: "Inventory",
        footer_thumbnails: [],
        border_and_ui_style: "Gothic",
      },
    },
  };
}

describe("generated sheet mapping", () => {
  it("maps generated identity and physical fields instead of placeholders", () => {
    const sheet = mapGeneratedSheetToUi(generatedSheet(), {
      characterLevel: 5,
      sheetStyle: "Gothic Dark Fantasy",
    });

    expect(sheet.overview.race).toBe("Elf");
    expect(sheet.overview.age).toBe("244 years");
    expect(sheet.overview.gender).toBe("Male (he/him)");
    expect(sheet.physical.eyes).toBe("Amber-orange, glowing");
    expect(sheet.physical.hair).toBe("Long blonde braids");
    expect(sheet.physical.skin).toBe("Pale");
    expect(sheet.physical.scars).toContain("crack-like fissures");
    expect(sheet.physical.clothing).toContain("Maroon hood");
  });

  it("extracts obvious identity details from lore when older payloads omit fields", () => {
    const data = generatedSheet();
    data.character_data.physical_attributes = {
      height: "6'9\"",
      weight: "285 lbs",
      build: "Towering",
      distinguishing_feature: "Crack-like facial scarring",
    };

    const sheet = mapGeneratedSheetToUi(data, {
      characterLevel: 5,
      sheetStyle: "Gothic Dark Fantasy",
    });

    expect(sheet.overview.race).toBe("Elf");
    expect(sheet.physical.eyes.toLowerCase()).toContain("amber-orange");
    expect(sheet.physical.hair.toLowerCase()).toContain("blonde braids");
    expect(sheet.overview.age).toBe("");
    expect(sheet.overview.gender).toBe("");
  });

  it("classifies equipment by item meaning rather than list position", () => {
    const equipment = classifyInventoryItems([
      "Leather Crossed Harness",
      "Brass Spatial Calipers",
      "Blackened Leather Mask",
      "Starfall Reapers",
      "Vial of Starlight Tears",
      "Blackened Steel Chassis with Crimson Arc-Runes",
      "Salt-cured Vellum Vector Maps",
    ]);

    expect(equipment.primaryWeapon).toBe("Starfall Reapers");
    expect(equipment.armor).toContain("Leather Crossed Harness");
    expect(equipment.armor).toContain("Blackened Leather Mask");
    expect(equipment.armor).toContain("Blackened Steel Chassis");
    expect(equipment.utilityTools).toContain("Brass Spatial Calipers");
    expect(equipment.consumables).toBe("Vial of Starlight Tears");
    expect(equipment.consumables).not.toContain("Mask");
    expect(equipment.consumables).not.toContain("Calipers");
  });

  it("does not invent equipment labels for missing categories", () => {
    const equipment = classifyInventoryItems(["Oak Staff"]);
    expect(equipment.primaryWeapon).toBe("Oak Staff");
    expect(equipment.armor).toBe("");
    expect(equipment.consumables).toBe("");
    expect(equipment.relics).toBe("");
  });

  it("keeps the generation contract from padding supplied inventory", async () => {
    const server = await readFile(path.resolve("server.ts"), "utf8");
    expect(server).not.toContain("Relic of the ${style} Era");
    expect(server).toContain("MUST echo exactly the supplied items");
    expect(server).toContain("inventory_items = suppliedInventory");
    expect(server).toContain('"race": "string (empty if undetermined)"');
    expect(server).toContain('"eyes": "string (empty if undetermined)"');
    expect(server).toContain('"hair": "string (empty if undetermined)"');
  });
});
