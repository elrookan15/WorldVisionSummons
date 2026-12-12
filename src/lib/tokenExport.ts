// Phase A5 — VTT token export: circular crop, border styles, transparent PNG.

export type TokenBorderId = "gold" | "silver" | "obsidian" | "crimson" | "arcane" | "none";

export interface TokenBorder {
  id: TokenBorderId;
  label: string;
  /** Ring colors, outer to inner. Empty = no border. */
  rings: string[];
}

export const TOKEN_BORDERS: TokenBorder[] = [
  { id: "gold", label: "Gold", rings: ["#8a6d1f", "#f5d67b", "#b8912f"] },
  { id: "silver", label: "Silver", rings: ["#5b6470", "#e8edf2", "#9aa5b1"] },
  { id: "obsidian", label: "Obsidian", rings: ["#000000", "#3a3a42", "#101014"] },
  { id: "crimson", label: "Crimson", rings: ["#5c0d12", "#e31e24", "#8f1218"] },
  { id: "arcane", label: "Arcane", rings: ["#2b1055", "#8b5cf6", "#38bdf8"] },
  { id: "none", label: "No border", rings: [] },
];

export const TOKEN_SIZE = 512;

export interface TokenGeometry {
  size: number;
  center: number;
  outerRadius: number;
  imageRadius: number;
  ringWidths: number[];
}

/** Pure geometry: rings occupy the outer 8% of the radius, split evenly. */
export function tokenGeometry(border: TokenBorder, size: number = TOKEN_SIZE): TokenGeometry {
  const center = size / 2;
  const outerRadius = size / 2;
  const ringTotal = border.rings.length === 0 ? 0 : Math.round(outerRadius * 0.08);
  const ringWidths = border.rings.map(() => ringTotal / border.rings.length);
  return {
    size,
    center,
    outerRadius,
    imageRadius: outerRadius - ringTotal,
    ringWidths,
  };
}

export function borderById(id: TokenBorderId): TokenBorder {
  return TOKEN_BORDERS.find((b) => b.id === id) ?? TOKEN_BORDERS[0];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Token export could not load the portrait image."));
    img.src = src;
  });
}

/**
 * Render a 512x512 transparent PNG token: portrait center-cropped into a
 * circle (biased toward the top so faces survive), optional border rings.
 */
export async function renderTokenPng(
  src: string,
  borderId: TokenBorderId,
  size: number = TOKEN_SIZE
): Promise<Blob> {
  if (!src.trim()) throw new Error("No portrait image is available for token export.");
  const border = borderById(borderId);
  const geo = tokenGeometry(border, size);
  const img = await loadImage(src);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable in this browser.");

  // Center-crop square, biased up (faces live in the top half of portraits).
  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = Math.max(0, (img.height - side) * 0.25);

  ctx.save();
  ctx.beginPath();
  ctx.arc(geo.center, geo.center, geo.imageRadius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(
    img, sx, sy, side, side,
    geo.center - geo.imageRadius, geo.center - geo.imageRadius,
    geo.imageRadius * 2, geo.imageRadius * 2
  );
  ctx.restore();

  let radius = geo.outerRadius;
  border.rings.forEach((color, i) => {
    const width = geo.ringWidths[i];
    ctx.beginPath();
    ctx.arc(geo.center, geo.center, radius - width / 2, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    radius -= width;
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Token PNG encoding failed."))),
      "image/png"
    );
  });
}

export async function downloadToken(
  src: string,
  characterName: string,
  borderId: TokenBorderId
): Promise<void> {
  const blob = await renderTokenPng(src, borderId);
  const url = URL.createObjectURL(blob);
  const safe = characterName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "character";
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safe}-token.png`;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
