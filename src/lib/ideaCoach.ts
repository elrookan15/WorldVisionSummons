// Phase B3/B4 — Idea Coach: sheet audit, guided Q&A, portrait prompt doctor.
// Self-contained pure logic; UI lives in GeminiChatModal / ImageEditorModal.
// B1/B2 (suggestion cards + mode chips) land in a parallel PR: audit findings
// and guided proposals here use the existing CharacterProposal apply path, so
// they can be re-rendered as B1 suggestion cards without data changes.
import type { CharacterProposal } from "./characterProposal";

// ---------- Sheet summary ----------

export interface SheetSummary {
  name: string;
  classRole: string;
  style: string;
  lore: string;
  inventory: string;
  traits: string;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

/** Normalize the loose characterContext record App passes to the chat modal. */
export function summarizeSheet(context: Record<string, unknown> | undefined): SheetSummary {
  const ctx = context ?? {};
  const overview = record(ctx.overview);
  const loreObj = record(ctx.lore);
  const equipment = record(ctx.equipment);
  const signature = record(ctx.signature_attributes ?? ctx.signatureAttributes ?? ctx.personality);
  const traitText = Object.entries(signature)
    .filter(([, v]) => typeof v === "string" && v.trim())
    .map(([k, v]) => `${k}: ${String(v).trim()}`)
    .join("; ");
  const inventoryRaw = ctx.inventory_items ?? ctx.inventory ?? equipment.weapons ?? "";
  return {
    name: str(ctx.character_name) || str(ctx.name),
    classRole: str(ctx.character_class) || str(overview.classRole),
    style: str(ctx.sheet_style) || str(ctx.style),
    lore: str(ctx.character_lore) || str(loreObj.backstory),
    inventory: typeof inventoryRaw === "string" ? inventoryRaw.trim() : JSON.stringify(inventoryRaw),
    traits: traitText,
  };
}

// ---------- B3: critique & consistency audit ----------

export type AuditSeverity = "contradiction" | "gap" | "cliche";
export type AuditFixField = "name" | "classRole" | "style" | "lore" | "inventory";

export interface AuditFinding {
  severity: AuditSeverity;
  title: string;
  detail: string;
  fixField?: AuditFixField;
  fixValue?: string;
  source: "local" | "model";
}

const WEAPON_WORDS = [
  "axe", "sword", "blade", "dagger", "mace", "spear", "bow", "crossbow",
  "executioner", "warhammer", "scythe", "gun", "rifle", "pistol",
];
const PACIFIST_WORDS = ["pacifist", "nonviolent", "non-violent", "refuses to kill", "never harms", "vow of peace", "abhors violence"];

/**
 * Deterministic checks that run offline and instantly. The model audit adds
 * depth; these guarantee the seeded-contradiction class is always flagged.
 */
export function localConsistencyChecks(summary: SheetSummary): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const lore = summary.lore.toLowerCase();
  const gear = summary.inventory.toLowerCase();
  const pacifist = PACIFIST_WORDS.find((w) => lore.includes(w) || summary.traits.toLowerCase().includes(w));
  const weapon = WEAPON_WORDS.find((w) => gear.includes(w));
  if (pacifist && weapon) {
    findings.push({
      severity: "contradiction",
      title: "Pacifist lore vs lethal gear",
      detail: `Lore/traits say "${pacifist}" but inventory carries a ${weapon}. Either the vow has a cost and a story, or the gear does not belong.`,
      fixField: "inventory",
      fixValue: summary.inventory.replace(new RegExp(`[^,]*${weapon}[^,]*,?`, "i"), "").replace(/,\s*,/g, ",").trim() || "Traveler's staff, healer's kit",
      source: "local",
    });
  }
  if (!summary.lore) {
    findings.push({
      severity: "gap",
      title: "No lore on sheet",
      detail: "Backstory is empty, so traits and gear have nothing to contradict or confirm. One wound and one want would anchor the character.",
      source: "local",
    });
  }
  if (!summary.inventory) {
    findings.push({
      severity: "gap",
      title: "No signature gear",
      detail: "Inventory is empty. One object with a history does more characterization than a full equipment list.",
      source: "local",
    });
  }
  return findings;
}

export function buildAuditPrompt(summary: SheetSummary): string {
  return [
    "Audit this character sheet for consistency. Be specific and unsparing; do not rewrite the character.",
    `Name: ${summary.name || "(unnamed)"}`,
    `Class/Role: ${summary.classRole || "(none)"}`,
    `Style: ${summary.style || "(none)"}`,
    `Lore: ${summary.lore || "(empty)"}`,
    `Inventory: ${summary.inventory || "(empty)"}`,
    `Traits: ${summary.traits || "(none)"}`,
    "",
    "Reply with up to 5 findings. For each, emit exactly one block:",
    "[AUDIT]",
    "Severity: contradiction|gap|cliche",
    "Title: short title",
    "Detail: one or two sentences naming the exact conflicting elements",
    "FixField: name|classRole|style|lore|inventory (only if a concrete replacement value follows)",
    "Fix: the replacement value for that field (omit both Fix lines if no concrete fix)",
    "[/AUDIT]",
  ].join("\n");
}

const AUDIT_BLOCK = /\[AUDIT\]([\s\S]*?)\[\/AUDIT\]/gi;
const SEVERITIES: AuditSeverity[] = ["contradiction", "gap", "cliche"];
const FIX_FIELDS: AuditFixField[] = ["name", "classRole", "style", "lore", "inventory"];

function blockField(block: string, label: string): string {
  const match = block.match(new RegExp(`${label}:\\s*([^\\n\\r]+)`, "i"));
  return match ? match[1].trim() : "";
}

/** Parse model audit blocks. Malformed blocks are skipped, never thrown. */
export function parseAuditFindings(text: string): AuditFinding[] {
  const findings: AuditFinding[] = [];
  for (const match of text.matchAll(AUDIT_BLOCK)) {
    const block = match[1];
    const severityRaw = blockField(block, "Severity").toLowerCase();
    const severity = SEVERITIES.find((s) => severityRaw.includes(s));
    const title = blockField(block, "Title");
    const detail = blockField(block, "Detail");
    if (!severity || !title || !detail) continue;
    const fixFieldRaw = blockField(block, "FixField");
    const fixField = FIX_FIELDS.find((f) => f.toLowerCase() === fixFieldRaw.toLowerCase());
    const fixValue = blockField(block, "Fix");
    findings.push({
      severity,
      title: title.slice(0, 120),
      detail: detail.slice(0, 600),
      ...(fixField && fixValue ? { fixField, fixValue: fixValue.slice(0, 800) } : {}),
      source: "model",
    });
    if (findings.length >= 8) break;
  }
  return findings;
}

export function stripAuditBlocks(text: string): string {
  return text.replace(/\[AUDIT\][\s\S]*?\[\/AUDIT\]/gi, "").trim();
}

/** Convert a finding's concrete fix into the existing proposal apply shape. */
export function findingFixProposal(finding: AuditFinding): CharacterProposal | null {
  if (!finding.fixField || !finding.fixValue) return null;
  const proposal: CharacterProposal = { name: "", classRole: "", style: "", lore: "", inventory: "" };
  proposal[finding.fixField] = finding.fixValue;
  return proposal;
}

// ---------- B4a: guided 5-question creation ----------

export interface GuidedQuestion {
  id: "genre" | "role" | "wound" | "want" | "quirk";
  prompt: string;
  options: string[];
}

export const GUIDED_QUESTIONS: GuidedQuestion[] = [
  {
    id: "genre",
    prompt: "What world do they belong to?",
    options: ["Gothic Dark Fantasy", "High Fantasy", "Cyberpunk", "Solarpunk", "Weird West", "Cosmic Horror"],
  },
  {
    id: "role",
    prompt: "What do they do when trouble starts?",
    options: ["Frontline guardian", "Shadow operative", "Battle mage", "Field medic", "Monster hunter", "Reluctant prophet"],
  },
  {
    id: "wound",
    prompt: "What broke them, once?",
    options: ["Betrayed by their order", "Survived what their family did not", "A power they cannot switch off", "An oath that costs more every year"],
  },
  {
    id: "want",
    prompt: "What do they want more than safety?",
    options: ["Redemption in one specific pair of eyes", "The truth about their origin", "A home nobody can take", "Revenge, served precisely"],
  },
  {
    id: "quirk",
    prompt: "What small thing makes them unmistakable?",
    options: ["Collects enemy insignia", "Talks to their weapon", "Never sits with their back to a door", "Hums funeral songs while working"],
  },
];

export type GuidedAnswers = Partial<Record<GuidedQuestion["id"], string>>;

export function guidedComplete(answers: GuidedAnswers): boolean {
  return GUIDED_QUESTIONS.every((q) => (answers[q.id] ?? "").trim().length > 0);
}

/**
 * Compile answers into a proposal the existing apply path consumes, plus a
 * chat prompt asking the model to name and deepen it. The local proposal is
 * immediately applyable; the model pass is optional polish.
 */
export function compileGuidedAnswers(answers: GuidedAnswers): { proposal: CharacterProposal; chatPrompt: string } {
  const genre = (answers.genre ?? "").trim() || "High Fantasy";
  const role = (answers.role ?? "").trim() || "Wanderer";
  const wound = (answers.wound ?? "").trim();
  const want = (answers.want ?? "").trim();
  const quirk = (answers.quirk ?? "").trim();
  const loreParts = [
    wound ? `Wound: ${wound}.` : "",
    want ? `Want: ${want}.` : "",
    quirk ? `Tell: ${quirk}.` : "",
  ].filter(Boolean);
  const proposal: CharacterProposal = {
    // Epithet placeholder — the model pass or the user supplies a real name.
    name: `The ${role}`.slice(0, 80),
    classRole: role.slice(0, 80),
    style: genre.slice(0, 80),
    lore: loreParts.join(" ").slice(0, 800),
    inventory: "",
  };
  const chatPrompt = [
    "Forge a character from these guided answers. Give them a real name, one signature item, and sharpen the lore into 2-3 sentences without losing the wound, want, or tell.",
    `Genre/style: ${genre}`,
    `Role: ${role}`,
    `Wound: ${wound || "(open)"}`,
    `Want: ${want || "(open)"}`,
    `Quirk/tell: ${quirk || "(open)"}`,
    "End with a [CHARACTER_PROPOSAL] block (Name/Class/Style/Lore/Inventory) so I can apply it to the generator.",
  ].join("\n");
  return { proposal, chatPrompt };
}

// ---------- B4b: portrait prompt doctor ----------

export const PORTRAIT_TWEAK_STORAGE_KEY = "wvs.portraitPromptTweak";
const TWEAK_MAX_AGE_MS = 30 * 60 * 1000;

export interface PortraitTweakHandoff {
  tweak: string;
  characterName: string;
  createdAt: number;
}

export function buildDoctorPrompt(summary: SheetSummary): string {
  return [
    "You are a portrait prompt doctor. Diagnose what a generated portrait of this character most likely gets wrong (generic face, wrong material, missing signature gear, flat lighting), then prescribe ONE improved prompt tweak.",
    `Name: ${summary.name || "(unnamed)"}`,
    `Class/Role: ${summary.classRole || "(none)"}`,
    `Style: ${summary.style || "(none)"}`,
    `Lore: ${summary.lore || "(empty)"}`,
    `Inventory: ${summary.inventory || "(empty)"}`,
    `Traits: ${summary.traits || "(none)"}`,
    "",
    "Rules for the tweak: name materials explicitly, make the signature element the dominant visual feature, state what it is NOT, one variable only. Keep it under 60 words.",
    "Reply with a short diagnosis, then exactly:",
    "[PORTRAIT_TWEAK]",
    "the tweak text",
    "[/PORTRAIT_TWEAK]",
  ].join("\n");
}

export function parsePortraitTweak(text: string): string | null {
  const match = text.match(/\[PORTRAIT_TWEAK\]([\s\S]*?)\[\/PORTRAIT_TWEAK\]/i);
  if (!match) return null;
  const tweak = match[1].trim().replace(/\s+/g, " ");
  return tweak ? tweak.slice(0, 600) : null;
}

export function stripPortraitTweakBlock(text: string): string {
  return text.replace(/\[PORTRAIT_TWEAK\][\s\S]*?\[\/PORTRAIT_TWEAK\]/gi, "").trim();
}

/**
 * Handoff route (documented choice): localStorage, because chat and Portrait
 * Studio are sibling modals mounted at different times in App. The chat writes
 * on explicit user click (split-brain: coach suggests, user applies); the
 * Studio consumes once on mount and clears it. 30-minute expiry prevents a
 * stale tweak landing on a later character.
 */
export function writePortraitTweak(tweak: string, characterName: string, now: number = Date.now()): void {
  const payload: PortraitTweakHandoff = { tweak: tweak.slice(0, 600), characterName, createdAt: now };
  try {
    localStorage.setItem(PORTRAIT_TWEAK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage unavailable (private mode/quota): handoff silently unavailable;
    // the tweak remains visible in chat for manual copy.
  }
}

export function consumePortraitTweak(now: number = Date.now()): PortraitTweakHandoff | null {
  try {
    const raw = localStorage.getItem(PORTRAIT_TWEAK_STORAGE_KEY);
    if (!raw) return null;
    localStorage.removeItem(PORTRAIT_TWEAK_STORAGE_KEY);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.tweak !== "string" || !obj.tweak.trim()) return null;
    if (typeof obj.createdAt !== "number" || now - obj.createdAt > TWEAK_MAX_AGE_MS) return null;
    return {
      tweak: obj.tweak,
      characterName: typeof obj.characterName === "string" ? obj.characterName : "",
      createdAt: obj.createdAt,
    };
  } catch {
    return null;
  }
}
