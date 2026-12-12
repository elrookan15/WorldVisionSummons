import { describe, expect, it } from "vitest";
import {
  addVariant,
  buildReferenceSet,
  characterKeyFor,
  keeperVariant,
  loadVariants,
  makeVariant,
  recordVariant,
  toggleKeeper,
  MAX_REFERENCE_IMAGES,
  type PortraitVariant,
} from "../lib/portraitHistory";

const img = (seed: string) => `data:image/png;base64,${seed.repeat(64)}`;
const variant = (
  seed: string,
  now: number,
  keeper = false,
): PortraitVariant =>
  makeVariant({
    characterKey: "draft:test|fighter",
    imageUrl: img(seed),
    source: "generation",
    keeper,
    now,
  });

describe("portrait variant history (A1)", () => {
  it("reroll never destroys the previous portrait", () => {
    const first = variant("a", 1000);
    const list = addVariant([first], variant("b", 2000));
    expect(list).toHaveLength(2);
    expect(list.map((v) => v.id)).toContain(first.id);
    expect(list[0].createdAt).toBe(2000); // newest first
  });

  it("dedupes identical portraits", () => {
    const list = addVariant([variant("a", 1000)], variant("a", 2000));
    expect(list).toHaveLength(1);
  });

  it("prunes to cap but never prunes keepers", () => {
    let list: PortraitVariant[] = [variant("k", 1, true)];
    for (let i = 0; i < 20; i++) list = addVariant(list, variant(`s${i}`, 100 + i), 12);
    expect(list).toHaveLength(12);
    expect(keeperVariant(list)?.imageUrl).toBe(img("k"));
  });

  it("toggleKeeper pins and unpins", () => {
    const v = variant("a", 1000);
    const pinned = toggleKeeper([v], v.id);
    expect(pinned[0].keeper).toBe(true);
    expect(toggleKeeper(pinned, v.id)[0].keeper).toBe(false);
  });

  it("characterKey prefers codex id, else name+class", () => {
    expect(characterKeyFor({ codexId: "x1", name: "A" })).toBe("codex:x1");
    expect(characterKeyFor({ name: " Trequinall ", charClass: "Assassin" })).toBe(
      "draft:trequinall|assassin",
    );
  });

  it("recordVariant persists via fallback store and skips SVG placeholders", async () => {
    const key = "draft:record-test|fighter";
    const afterSvg = await recordVariant({
      characterKey: key,
      imageUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      source: "generation",
      existing: [],
    });
    expect(afterSvg).toHaveLength(0);
    const afterReal = await recordVariant({
      characterKey: key,
      imageUrl: img("z"),
      source: "generation",
      existing: afterSvg,
    });
    expect(afterReal).toHaveLength(1);
    expect(await loadVariants(key)).toHaveLength(1);
  });
});

describe("identity lock reference set (A2)", () => {
  it("lock on: keeper first, then current, then uploads, capped at 4", () => {
    const set = buildReferenceSet({
      lockEnabled: true,
      keeperUrl: img("k"),
      currentUrl: img("c"),
      uploads: [img("u1"), img("u2"), img("u3")],
      strength: 0.8,
    });
    expect(set.referenceImages).toHaveLength(MAX_REFERENCE_IMAGES);
    expect(set.referenceImages[0]).toBe(img("k"));
    expect(set.referenceImages[1]).toBe(img("c"));
    expect(set.referenceStrength).toBe(0.8);
  });

  it("lock off: only explicit uploads are sent", () => {
    const set = buildReferenceSet({
      lockEnabled: false,
      keeperUrl: img("k"),
      currentUrl: img("c"),
      uploads: [img("u1")],
    });
    expect(set.referenceImages).toEqual([img("u1")]);
  });

  it("dedupes, skips SVG placeholders, clamps strength", () => {
    const set = buildReferenceSet({
      lockEnabled: true,
      keeperUrl: img("k"),
      currentUrl: img("k"),
      uploads: ["data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", null, undefined],
      strength: 7,
    });
    expect(set.referenceImages).toEqual([img("k")]);
    expect(set.referenceStrength).toBe(1);
  });

  it("no keeper yet: current portrait anchors the lock", () => {
    const set = buildReferenceSet({
      lockEnabled: true,
      keeperUrl: null,
      currentUrl: img("c"),
      uploads: [],
    });
    expect(set.referenceImages).toEqual([img("c")]);
  });
});
