/**
 * Liacorian Bibori proposal -> full character sheet.
 * Apply Blueprint populates EVERY section from the proposal identity,
 * then the consistency engine aligns lore/physical/stats with each other.
 */
import type { CharacterProposal } from "./characterProposal";
import { buildQuickPresetSheet } from "./quickPreset";
import { repairSheetConsistency } from "./sheetConsistency";
import type { UiSheetData } from "./sheetMapper";
import { canonicalizeSheetStyle } from "./themeMap";

export function buildProposalSheet(proposal: CharacterProposal): UiSheetData {
  const style = canonicalizeSheetStyle(proposal.style || "High Fantasy");
  const base = buildQuickPresetSheet({
    name: proposal.name,
    style,
    category: "Liacorian Bibori Creation",
    charName: proposal.name,
    charClass: proposal.classRole,
    lore: proposal.lore,
    items: proposal.inventory,
  });
  base.player = "Liacorian Bibori — World Master";
  base.title = `${proposal.classRole} • ${style}`;
  if (proposal.lore && !base.lore.backstory.includes(proposal.lore))
    base.lore.backstory = `${proposal.lore} ${base.lore.backstory}`;
  if (proposal.inventory && !base.equipment.items.includes(proposal.inventory))
    base.equipment.items = `${proposal.inventory} — ${base.equipment.items}`;
  return repairSheetConsistency(base).sheet;
}
