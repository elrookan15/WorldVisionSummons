import { describe, expect, it } from "vitest";
import {
  composePortraitPrompt,
  FRAMING_PRESETS,
  STYLE_PRESETS,
  VARIANT_PRESETS,
} from "../lib/portraitPresets";
import { borderById, tokenGeometry, TOKEN_BORDERS, TOKEN_SIZE } from "../lib/tokenExport";

describe("portrait presets", () => {
  it("framing presets carry the four Phase A4 aspects", () => {
    expect(FRAMING_PRESETS.map((f) => f.aspectRatio)).toEqual(["3:4", "2:3", "1:1", "16:9"]);
  });

  it("style presets cover Phase A6 plus expanded photo types", () => {
    expect(STYLE_PRESETS.map((s) => s.id)).toEqual([
      "none", "painterly", "anime", "pixel", "photoreal", "ink", "noir", "mini-3d",
      "render-3d", "claymation", "steampunk", "watercolor", "comic",
      "low-poly", "voxel", "stained-glass", "ukiyo-e", "vaporwave",
    ]);
    expect(STYLE_PRESETS.filter((s) => s.id !== "none")).toHaveLength(17);
  });

  it("turnaround variant is a 16:9 front/side/back sheet with identity lock wording", () => {
    const composed = composePortraitPrompt({
      characterName: "Trequinall",
      sheetStyle: "Gothic Dark Fantasy",
      variant: "turnaround",
    });
    expect(composed.aspectRatio).toBe("16:9");
    expect(composed.prompt).toContain("front view, side view, and back view");
    expect(composed.prompt).toContain("same character identity");
  });

  it("variant aspect wins over framing; style layers into prompt", () => {
    const composed = composePortraitPrompt({
      characterName: "Teasothwen",
      sheetStyle: "Gothic Dark Fantasy",
      framing: "bust",
      stylePreset: "anime",
      variant: "scene",
      customPrompt: "emerald lightning",
    });
    expect(composed.aspectRatio).toBe("16:9");
    expect(composed.prompt).toContain("anime key visual");
    expect(composed.prompt).toContain("emerald lightning");
  });

  it("Noir layers monochrome hard-shadow lighting into the portrait prompt", () => {
    const composed = composePortraitPrompt({
      characterName: "Liacorian Bibori",
      sheetStyle: "Gothic Dark Fantasy",
      stylePreset: "noir",
    });
    expect(composed.prompt).toContain("high-contrast monochrome film noir");
    expect(composed.prompt).toContain("venetian-blind light");
    expect(composed.prompt).toContain("same character identity");
  });

  it("defaults compose a 3:4 bust with no style noise", () => {
    const composed = composePortraitPrompt({ characterName: "A", sheetStyle: "B" });
    expect(composed.aspectRatio).toBe("3:4");
    expect(composed.prompt).toContain("bust portrait");
  });

  it("every variant preset locks identity", () => {
    for (const v of VARIANT_PRESETS) expect(v.prompt).toContain("same character identity");
  });
});

describe("token export geometry", () => {
  it("six border styles, 512 default", () => {
    expect(TOKEN_BORDERS).toHaveLength(6);
    expect(TOKEN_SIZE).toBe(512);
  });

  it("bordered token: rings + image radius fill the outer radius", () => {
    const geo = tokenGeometry(borderById("gold"));
    const ringSum = geo.ringWidths.reduce((a, b) => a + b, 0);
    expect(geo.imageRadius + ringSum).toBeCloseTo(geo.outerRadius);
    expect(geo.center).toBe(256);
  });

  it("no-border token uses the full radius for the image", () => {
    const geo = tokenGeometry(borderById("none"));
    expect(geo.imageRadius).toBe(geo.outerRadius);
    expect(geo.ringWidths).toEqual([]);
  });
});
