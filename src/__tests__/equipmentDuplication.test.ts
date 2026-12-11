import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { classifyInventoryItems } from "../lib/sheetMapper";
import { EQUIPMENT_SLOT_KEYS, equipmentSlotValue } from "../lib/equipmentSlots";
import { pinPortrait, pinPortraitDownscaled } from "../lib/codex/finalizer";

// Live verification Dec 11, 2026: Teasothwen generated with this inventory.
// Secondary duplicated Primary; Consumables and Relics each showed the entire
// inventory verbatim because empty slots fell back to weapons/items in the UI.
const TEASOTHWEN_INVENTORY = [
  "Starfall Reapers (twin crescent hatchets)",
  "black plate armor",
  "maroon oxblood hood",
  "black nose-and-mouth mask",
  "crossed leather harness",
  "brass spatial calipers",
];

describe("equipment duplication regression", () => {
  it("classifies the Teasothwen inventory into exactly one slot per item", () => {
    const equipment = classifyInventoryItems(TEASOTHWEN_INVENTORY);
    expect(equipment.primaryWeapon).toBe("Starfall Reapers (twin crescent hatchets)");
    expect(equipment.armor).toBe(
      "black plate armor, maroon oxblood hood, black nose-and-mouth mask, crossed leather harness"
    );
    expect(equipment.utilityTools).toBe("brass spatial calipers");
    expect(equipment.secondaryFocus).toBe("");
    expect(equipment.consumables).toBe("");
    expect(equipment.relics).toBe("");
    expect(equipment.currency).toBe("");
  });

  it("renders empty slots empty instead of falling back to weapons/items", () => {
    const equipment = classifyInventoryItems(TEASOTHWEN_INVENTORY);
    const rendered = EQUIPMENT_SLOT_KEYS.map((key) => equipmentSlotValue(equipment, key));
    expect(rendered).toEqual([
      "Starfall Reapers (twin crescent hatchets)",
      "",
      "black plate armor, maroon oxblood hood, black nose-and-mouth mask, crossed leather harness",
      "brass spatial calipers",
      "",
      "",
      "",
    ]);
    for (const item of TEASOTHWEN_INVENTORY) {
      const appearances = rendered.filter((slot) => slot.includes(item)).length;
      expect(appearances, `${item} should appear in exactly one slot`).toBe(1);
    }
  });

  it("keeps a genuine second weapon/focus in secondary only", () => {
    const equipment = classifyInventoryItems([
      "Starfall Reapers (twin crescent hatchets)",
      "buckler shield",
      "healing potion",
      "amulet of the hollow moon",
    ]);
    expect(equipmentSlotValue(equipment, "secondaryFocus")).toBe("buckler shield");
    expect(equipmentSlotValue(equipment, "consumables")).toBe("healing potion");
    expect(equipmentSlotValue(equipment, "relics")).toBe("amulet of the hollow moon");
  });

  it("has no fallbackKey slot rendering left in App.tsx", async () => {
    const app = await readFile(path.resolve(__dirname, "../App.tsx"), "utf8");
    expect(app).not.toContain("fallbackKey");
    expect(app).toContain("equipmentSlotValue");
  });
});

describe("finalizer portrait pinning", () => {
  it("downscales an oversized generated portrait instead of dropping it to the sigil", async () => {
    const oversized = `data:image/jpeg;base64,${"A".repeat(400_000)}`;
    expect(pinPortrait(oversized)).toBeNull();

    const pinned = await pinPortraitDownscaled(oversized, {
      loadImage: async () => ({ width: 2048, height: 2048 }),
      renderJpeg: (_image, width, height, quality) =>
        `data:image/jpeg;base64,${"B".repeat(Math.round(width * height * quality * 0.05))}`,
    });
    expect(pinned).not.toBeNull();
    expect(pinned!.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(pinned!.length).toBeLessThanOrEqual(350_000);
  });

  it("passes through portraits that already fit and remote URLs unchanged", async () => {
    const small = `data:image/png;base64,${"A".repeat(1_000)}`;
    await expect(pinPortraitDownscaled(small)).resolves.toBe(small);
    await expect(pinPortraitDownscaled("https://example.test/p.png")).resolves.toBe(
      "https://example.test/p.png"
    );
    await expect(pinPortraitDownscaled(null)).resolves.toBeNull();
  });

  it("wires the downscaled portrait into the finalizer plate", async () => {
    const finalizer = await readFile(
      path.resolve(__dirname, "../components/CodexFinalizer.tsx"),
      "utf8"
    );
    expect(finalizer).toContain("pinPortraitDownscaled");
  });
});
