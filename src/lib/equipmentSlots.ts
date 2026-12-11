import type { ClassifiedEquipment } from "./sheetMapper";

/**
 * The seven loadout slots shown on the sheet, in display order.
 * A slot renders only its own classified items: empty categories stay empty.
 * Never fall back to the aggregate `weapons`/`items` strings here — that
 * duplicated the primary weapon into Secondary and the full inventory into
 * Consumables/Relics (live verification, Dec 11, 2026).
 */
export const EQUIPMENT_SLOT_KEYS = [
  "primaryWeapon",
  "secondaryFocus",
  "armor",
  "utilityTools",
  "consumables",
  "relics",
  "currency",
] as const;

export type EquipmentSlotKey = (typeof EQUIPMENT_SLOT_KEYS)[number];

export function equipmentSlotValue(
  equipment: ClassifiedEquipment,
  key: EquipmentSlotKey
): string {
  return equipment[key] ?? "";
}
