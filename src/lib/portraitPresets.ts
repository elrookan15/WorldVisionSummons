// Phase A3/A4/A6 — portrait variant, framing, and style presets.
import { backgroundDirectiveForInstruction, hasExplicitBackgroundInstruction } from "./themeBackgrounds";
// Pure data + prompt composition so it is unit-testable without the UI.

export type FramingId = "bust" | "full-body" | "square" | "wide";
export type StylePresetId =
  | "none" | "painterly" | "anime" | "pixel" | "photoreal" | "ink" | "noir" | "mini-3d"
  | "render-3d" | "claymation" | "steampunk" | "watercolor" | "comic"
  | "low-poly" | "voxel" | "stained-glass" | "ukiyo-e" | "vaporwave";
export type VariantId = "pose" | "expression" | "outfit" | "scene" | "turnaround";

export interface FramingPreset {
  id: FramingId;
  label: string;
  aspectRatio: string;
  prompt: string;
}

export const FRAMING_PRESETS: FramingPreset[] = [
  { id: "bust", label: "Bust 3:4", aspectRatio: "3:4", prompt: "bust portrait, head and shoulders, face clearly visible" },
  { id: "full-body", label: "Full body 2:3", aspectRatio: "2:3", prompt: "full-body shot, entire figure head to feet, standing pose" },
  { id: "square", label: "Square 1:1", aspectRatio: "1:1", prompt: "square composition, centered subject, headroom balanced" },
  { id: "wide", label: "Wide 16:9", aspectRatio: "16:9", prompt: "wide cinematic composition, subject in environment, landscape framing" },
];

export interface StylePreset {
  id: StylePresetId;
  label: string;
  prompt: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  { id: "none", label: "Codex default", prompt: "" },
  { id: "painterly", label: "Painterly", prompt: "oil painting, visible brushwork, impasto highlights, classical portrait lighting" },
  { id: "anime", label: "Anime", prompt: "anime key visual, cel shading, clean lineart, vibrant color" },
  { id: "pixel", label: "Pixel", prompt: "16-bit pixel art sprite, limited palette, crisp pixels, retro RPG portrait" },
  { id: "photoreal", label: "Photoreal", prompt: "photorealistic, 85mm lens, natural skin texture, studio lighting" },
  { id: "ink", label: "Ink", prompt: "black ink illustration, cross-hatching, high contrast, minimal color wash" },
  { id: "noir", label: "Noir", prompt: "high-contrast monochrome film noir portrait, hard shadows, venetian-blind light, deep blacks and bright highlights, keep the exact same character identity, face, hair, and signature gear" },
  { id: "mini-3d", label: "3D mini", prompt: "painted tabletop miniature on a round base, studio product photo, dramatic rim light" },
  { id: "render-3d", label: "3D render", prompt: "high-end 3D character render, subsurface scattering, cinematic three-point lighting, game key art quality" },
  { id: "claymation", label: "Claymation", prompt: "claymation stop-motion figure, hand-sculpted clay texture with fingerprint detail, miniature set, soft practical lighting" },
  { id: "steampunk", label: "Steampunk", prompt: "steampunk portrait, brass gears and riveted copper, leather and goggles, Victorian industrial machinery, warm sepia gaslight" },
  { id: "watercolor", label: "Watercolor", prompt: "loose watercolor painting, pigment blooms and paper grain, soft edges, luminous washes" },
  { id: "comic", label: "Comic", prompt: "bold comic book illustration, heavy ink outlines, halftone dots, saturated flat color" },
  { id: "low-poly", label: "Low poly", prompt: "low-poly 3D model, faceted flat-shaded geometry, clean minimal color palette, studio backdrop" },
  { id: "voxel", label: "Voxel", prompt: "voxel art character built from tiny cubes, isometric charm, crisp blocky forms" },
  { id: "stained-glass", label: "Stained glass", prompt: "stained glass window portrait, jewel-toned glass panes with dark lead lines, backlit glow" },
  { id: "ukiyo-e", label: "Ukiyo-e", prompt: "ukiyo-e woodblock print, flat color planes, flowing line work, traditional Japanese composition" },
  { id: "vaporwave", label: "Vaporwave", prompt: "vaporwave aesthetic, pastel pink and cyan gradients, chrome highlights, retro grid sunset" },
];

export interface VariantPreset {
  id: VariantId;
  label: string;
  aspectRatio: string;
  prompt: string;
}

const IDENTITY = "Keep the exact same character identity, face, hair, and signature gear as the reference image.";

export const VARIANT_PRESETS: VariantPreset[] = [
  { id: "pose", label: "New pose", aspectRatio: "3:4", prompt: `${IDENTITY} Change only the pose to a dynamic action stance.` },
  { id: "expression", label: "Expression", aspectRatio: "3:4", prompt: `${IDENTITY} Change only the facial expression to determined and battle-ready.` },
  { id: "outfit", label: "Outfit", aspectRatio: "2:3", prompt: `${IDENTITY} Change only the outfit to formal ceremonial attire fitting their faction.` },
  { id: "scene", label: "Scene", aspectRatio: "16:9", prompt: `${IDENTITY} Place the character in a dramatic environment scene that fits their story.` },
  { id: "turnaround", label: "Turnaround", aspectRatio: "16:9", prompt: `${IDENTITY} Character turnaround sheet: front view, side view, and back view of the same character in a row on a plain background, consistent proportions and outfit.` },
];

export function framingById(id: FramingId): FramingPreset {
  return FRAMING_PRESETS.find((f) => f.id === id) ?? FRAMING_PRESETS[0];
}

export function styleById(id: StylePresetId): StylePreset {
  return STYLE_PRESETS.find((s) => s.id === id) ?? STYLE_PRESETS[0];
}

export function variantById(id: VariantId): VariantPreset {
  return VARIANT_PRESETS.find((v) => v.id === id) ?? VARIANT_PRESETS[0];
}

export interface ComposePortraitPromptInput {
  characterName: string;
  sheetStyle: string;
  customPrompt?: string;
  framing?: FramingId;
  stylePreset?: StylePresetId;
  variant?: VariantId;
}

export interface ComposedPortraitPrompt {
  prompt: string;
  aspectRatio: string;
}

/** Variant aspect wins over framing (turnaround/scene need wide); style layers on top. */
export function composePortraitPrompt(input: ComposePortraitPromptInput): ComposedPortraitPrompt {
  const framing = framingById(input.framing ?? "bust");
  const style = styleById(input.stylePreset ?? "none");
  const variant = input.variant ? variantById(input.variant) : null;
  const parts = [
    `${input.characterName}, ${input.sheetStyle} visual codex portrait`,
    variant ? variant.prompt : framing.prompt,
    style.prompt,
    // Turnaround is a plain-background reference sheet by design; every
    // other final image gets a Theme Engine background unless the user's
    // custom prompt explicitly sets one.
    variant?.id === "turnaround"
      ? ""
      : backgroundDirectiveForInstruction(input.sheetStyle, input.characterName, input.customPrompt),
    hasExplicitBackgroundInstruction(input.customPrompt) ? "" : (input.customPrompt?.trim() ?? ""),
  ].filter(Boolean);
  return {
    prompt: parts.join(", "),
    aspectRatio: variant ? variant.aspectRatio : framing.aspectRatio,
  };
}
