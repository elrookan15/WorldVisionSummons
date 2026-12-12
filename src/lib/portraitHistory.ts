/**
 * Portrait variant history + identity-lock reference logic (Phase A1/A2).
 *
 * A1: rerolling must never destroy the previous portrait. Variants are kept
 * per character (IndexedDB in the browser, in-memory fallback elsewhere),
 * downscaled before storage so quota is not blown by 2K data URLs.
 * A2: "Lock identity" builds a reference set (keeper first, then current,
 * then uploads, max 4) that is actually sent in the image request payload.
 *
 * Pure helpers are exported separately from storage so they are unit-testable
 * without a browser.
 */

export interface PortraitVariant {
  id: string;
  characterKey: string;
  /** Data URL (downscaled when stored) or remote URL. */
  imageUrl: string;
  createdAt: number;
  keeper: boolean;
  source: "generation" | "studio" | "restore" | "import";
}

export const MAX_VARIANTS_PER_CHARACTER = 12;
export const MAX_REFERENCE_IMAGES = 4;
export const HISTORY_MAX_DIMENSION = 1024;

export function characterKeyFor(input: {
  codexId?: string | null;
  name?: string | null;
  charClass?: string | null;
}): string {
  if (input.codexId) return `codex:${input.codexId}`;
  const name = (input.name ?? "").trim().toLowerCase();
  const cls = (input.charClass ?? "").trim().toLowerCase();
  return `draft:${name || "unnamed"}|${cls || "unknown"}`;
}

/** Cheap stable fingerprint so identical portraits are not stored twice. */
export function portraitFingerprint(imageUrl: string): string {
  let hash = 5381;
  const sample =
    imageUrl.length > 4096
      ? imageUrl.slice(0, 2048) + imageUrl.slice(-2048)
      : imageUrl;
  for (let i = 0; i < sample.length; i++) {
    hash = ((hash << 5) + hash + sample.charCodeAt(i)) >>> 0;
  }
  return `${imageUrl.length}:${hash.toString(36)}`;
}

export function makeVariant(input: {
  characterKey: string;
  imageUrl: string;
  source: PortraitVariant["source"];
  keeper?: boolean;
  now?: number;
}): PortraitVariant {
  const now = input.now ?? Date.now();
  return {
    id: `${now.toString(36)}-${portraitFingerprint(input.imageUrl)}`,
    characterKey: input.characterKey,
    imageUrl: input.imageUrl,
    createdAt: now,
    keeper: Boolean(input.keeper),
    source: input.source,
  };
}

/**
 * Add a variant, dedupe by fingerprint, and prune to the cap.
 * Keepers are never pruned; newest non-keepers fill the remaining slots.
 * Returns a new list sorted newest-first. Input is not mutated.
 */
export function addVariant(
  existing: PortraitVariant[],
  next: PortraitVariant,
  max: number = MAX_VARIANTS_PER_CHARACTER,
): PortraitVariant[] {
  const fp = portraitFingerprint(next.imageUrl);
  const deduped = existing.filter(
    (v) => portraitFingerprint(v.imageUrl) !== fp,
  );
  const merged = [next, ...deduped].sort((a, b) => b.createdAt - a.createdAt);
  if (merged.length <= max) return merged;
  const keepers = merged.filter((v) => v.keeper);
  const rest = merged.filter((v) => !v.keeper);
  const slots = Math.max(0, max - keepers.length);
  return [...keepers, ...rest.slice(0, slots)].sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export function toggleKeeper(
  existing: PortraitVariant[],
  id: string,
): PortraitVariant[] {
  return existing.map((v) =>
    v.id === id ? { ...v, keeper: !v.keeper } : v,
  );
}

export function keeperVariant(
  variants: PortraitVariant[],
): PortraitVariant | null {
  const keepers = variants
    .filter((v) => v.keeper)
    .sort((a, b) => b.createdAt - a.createdAt);
  return keepers[0] ?? null;
}

export interface ReferenceSet {
  referenceImages: string[];
  referenceStrength: number;
}

/**
 * Build the identity-lock reference set sent with an image request.
 * Lock off -> only explicit uploads (existing studio behavior).
 * Lock on  -> keeper first, then current portrait, then uploads.
 * Deduped by fingerprint, capped at MAX_REFERENCE_IMAGES, strength clamped.
 * Procedural SVG placeholders are never used as identity references.
 */
export function buildReferenceSet(input: {
  lockEnabled: boolean;
  keeperUrl?: string | null;
  currentUrl?: string | null;
  uploads?: Array<string | null | undefined>;
  strength?: number;
}): ReferenceSet {
  const strength = Math.min(1, Math.max(0, input.strength ?? 0.65));
  const candidates: Array<string | null | undefined> = input.lockEnabled
    ? [input.keeperUrl, input.currentUrl, ...(input.uploads ?? [])]
    : [...(input.uploads ?? [])];
  const seen = new Set<string>();
  const referenceImages: string[] = [];
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (candidate.startsWith("data:image/svg")) continue;
    const fp = portraitFingerprint(candidate);
    if (seen.has(fp)) continue;
    seen.add(fp);
    referenceImages.push(candidate);
    if (referenceImages.length >= MAX_REFERENCE_IMAGES) break;
  }
  return { referenceImages, referenceStrength: strength };
}

/** Downscale a data URL for history storage; no-op outside the browser. */
export async function downscaleForHistory(
  imageUrl: string,
  maxDimension: number = HISTORY_MAX_DIMENSION,
): Promise<string> {
  if (typeof document === "undefined") return imageUrl;
  if (!imageUrl.startsWith("data:image/") || imageUrl.startsWith("data:image/svg")) {
    return imageUrl;
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image load failed"));
      el.src = imageUrl;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    if (scale >= 1 && imageUrl.length < 600_000) return imageUrl;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return imageUrl;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return imageUrl;
  }
}

// --- Storage: IndexedDB with in-memory fallback ---------------------------

const DB_NAME = "worldvision-portrait-history";
const STORE = "variants";
const memoryStore = new Map<string, PortraitVariant[]>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

async function idbAll(db: IDBDatabase): Promise<PortraitVariant[]> {
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () =>
      resolve((req.result as PortraitVariant[]).filter(Boolean));
    req.onerror = () => resolve([]);
  });
}

async function idbReplaceCharacter(
  db: IDBDatabase,
  characterKey: string,
  variants: PortraitVariant[],
): Promise<void> {
  const existing = (await idbAll(db)).filter(
    (v) => v.characterKey === characterKey,
  );
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const old of existing) store.delete(old.id);
    for (const v of variants) store.put(v);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}

export async function loadVariants(
  characterKey: string,
): Promise<PortraitVariant[]> {
  const db = await openDb();
  if (!db) return memoryStore.get(characterKey) ?? [];
  const all = await idbAll(db);
  db.close();
  return all
    .filter((v) => v.characterKey === characterKey)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveVariants(
  characterKey: string,
  variants: PortraitVariant[],
): Promise<void> {
  memoryStore.set(characterKey, variants);
  const db = await openDb();
  if (!db) return;
  await idbReplaceCharacter(db, characterKey, variants);
  db.close();
}

/** Record a portrait into history (downscaled) and return the new list. */
export async function recordVariant(input: {
  characterKey: string;
  imageUrl: string;
  source: PortraitVariant["source"];
  existing: PortraitVariant[];
}): Promise<PortraitVariant[]> {
  if (!input.imageUrl || input.imageUrl.startsWith("data:image/svg")) {
    return input.existing;
  }
  const stored = await downscaleForHistory(input.imageUrl);
  const next = addVariant(
    input.existing,
    makeVariant({
      characterKey: input.characterKey,
      imageUrl: stored,
      source: input.source,
    }),
  );
  await saveVariants(input.characterKey, next);
  return next;
}
