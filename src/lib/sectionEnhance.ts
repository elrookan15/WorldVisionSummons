import { genreFlavorGuidance } from "./genreFlavor";
import type { UiSheetData } from "./sheetMapper";
import { repairSheetConsistency } from "./sheetConsistency";

/**
 * Per-section Enhance (WorldSmith-inspired): Bibori rewrites ONE sheet
 * section from a user instruction. The client previews the result and
 * applies/discards; nothing overwrites silently. Only the section's own
 * slice may change — sanitizeSectionSlice drops every other key.
 */
export const ENHANCE_SECTIONS = [
  { id: "identity", label: "Identity Dossier", keys: ["name", "title", "player", "overview"] },
  { id: "figure", label: "The Figure", keys: ["physical"] },
  { id: "lore", label: "Lore & Backstory", keys: ["lore"] },
  { id: "abilities", label: "Abilities & Skills", keys: ["abilities", "weaknesses", "skills", "magic"] },
  { id: "equipment", label: "Equipment & Inventory", keys: ["equipment"] },
  { id: "personality", label: "Personality & Psychology", keys: ["personality", "signatureAttributes"] },
  { id: "bonds", label: "Relationships & Bonds", keys: ["relationships"] },
  { id: "stats", label: "Stats & Attributes", keys: ["stats", "derivedStats"] },
] as const;

export type EnhanceSectionId = (typeof ENHANCE_SECTIONS)[number]["id"];
export const ENHANCE_INSTRUCTION_MAX = 500;

export function enhanceSectionById(id: unknown) {
  return ENHANCE_SECTIONS.find((s) => s.id === id);
}

export function sectionSlice(sheet: UiSheetData, id: EnhanceSectionId): Record<string, unknown> {
  const section = enhanceSectionById(id)!;
  const slice: Record<string, unknown> = {};
  for (const key of section.keys) slice[key] = (sheet as Record<string, unknown>)[key];
  return JSON.parse(JSON.stringify(slice));
}

const MAX_STRING = 4000;
function sanitizeValue(value: unknown, depth: number): unknown {
  if (typeof value === "string") return value.slice(0, MAX_STRING);
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(-1000, Math.min(100000, value)) : undefined;
  if (Array.isArray(value)) {
    if (depth > 3) return undefined;
    return value.slice(0, 12).map((v) => sanitizeValue(v, depth + 1)).filter((v) => v !== undefined);
  }
  if (value && typeof value === "object") {
    if (depth > 3) return undefined;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 40)) {
      const clean = sanitizeValue(v, depth + 1);
      if (clean !== undefined) out[k] = clean;
    }
    return out;
  }
  return undefined;
}

/** Keep only the section's own keys, merging field-by-field over current values. */
export function sanitizeSectionSlice(
  id: EnhanceSectionId,
  proposed: unknown,
  current: Record<string, unknown>,
): Record<string, unknown> | null {
  if (!proposed || typeof proposed !== "object" || Array.isArray(proposed)) return null;
  const section = enhanceSectionById(id);
  if (!section) return null;
  const out: Record<string, unknown> = JSON.parse(JSON.stringify(current));
  let changed = false;
  for (const key of section.keys) {
    if (!(key in (proposed as Record<string, unknown>))) continue;
    const clean = sanitizeValue((proposed as Record<string, unknown>)[key], 0);
    if (clean === undefined) continue;
    // Object slices merge per-field so a partial reply never blanks siblings.
    if (clean && typeof clean === "object" && !Array.isArray(clean)
        && current[key] && typeof current[key] === "object" && !Array.isArray(current[key])) {
      out[key] = { ...(current[key] as object), ...(clean as object) };
    } else {
      out[key] = clean;
    }
    changed = true;
  }
  return changed ? out : null;
}

/** Apply a previewed slice: only section keys change, consistency repaired. */
export function applySectionSlice(sheet: UiSheetData, id: EnhanceSectionId, slice: Record<string, unknown>): UiSheetData {
  const clean = sanitizeSectionSlice(id, slice, sectionSlice(sheet, id));
  if (!clean) return sheet;
  return repairSheetConsistency({ ...sheet, ...clean } as UiSheetData).sheet;
}

export function buildSectionEnhancePrompt(args: {
  sectionId: EnhanceSectionId;
  instruction: string;
  sheet: UiSheetData;
}): string {
  const section = enhanceSectionById(args.sectionId)!;
  const slice = sectionSlice(args.sheet, args.sectionId);
  return [
    `You are Liacorian Bibori enhancing ONE section of a WorldVision Summons character sheet: "${section.label}".`,
    `User instruction: ${args.instruction.slice(0, ENHANCE_INSTRUCTION_MAX)}`,
    "Rewrite ONLY this section following the instruction. Preserve every fact the instruction does not ask to change: names, class, level, genre, and anything other sections depend on.",
    "Output ONLY valid JSON with exactly these top-level keys, same shape and field names as the current section JSON below. No markdown, no commentary, no extra keys.",
    genreFlavorGuidance(args.sheet.sheet_style),
    `Character: ${args.sheet.name || "unnamed"}, ${args.sheet.overview?.classRole || "adventurer"}, style ${args.sheet.sheet_style}.`,
    `Current section JSON: ${JSON.stringify(slice).slice(0, 10000)}`,
  ].join("\n");
}

/** Procedural fallback when Gemini is unavailable: appends a directed note
 * to the section's longest text field so the preview is still meaningful. */
export function proceduralSectionEnhance(
  id: EnhanceSectionId,
  instruction: string,
  sheet: UiSheetData,
): Record<string, unknown> {
  const slice = sectionSlice(sheet, id);
  const note = ` Bibori's margin note, per instruction "${instruction.slice(0, 120)}": sharpen this against the character's oath, cost, and genre before the next session.`;
  let best: { obj: Record<string, unknown>; key: string; len: number } | null = null;
  const walk = (obj: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "string" && (!best || v.length > best.len)) best = { obj, key: k, len: v.length };
      else if (v && typeof v === "object" && !Array.isArray(v)) walk(v as Record<string, unknown>);
    }
  };
  walk(slice);
  if (best) {
    const b = best as { obj: Record<string, unknown>; key: string };
    b.obj[b.key] = `${b.obj[b.key]}${note}`;
  }
  return slice;
}
