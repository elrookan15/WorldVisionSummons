import { describe, expect, it } from "vitest";
import { adjacentRoutes, formatTabHash, parseTabHash } from "../lib/tabs";

describe("parseTabHash", () => {
  it("defaults to summon for empty/unknown hashes", () => {
    expect(parseTabHash("")).toEqual({ tab: "summon", section: "overview" });
    expect(parseTabHash("#brand-hero")).toEqual({ tab: "summon", section: "overview" });
    expect(parseTabHash("#/nope")).toEqual({ tab: "summon", section: "overview" });
  });
  it("parses top tabs", () => {
    expect(parseTabHash("#/portrait").tab).toBe("portrait");
    expect(parseTabHash("#/codex").tab).toBe("codex");
    expect(parseTabHash("#/bibori").tab).toBe("bibori");
  });
  it("parses sheet sections by slug and id, falls back to identity", () => {
    expect(parseTabHash("#/sheet/lore")).toEqual({ tab: "sheet", section: "lore" });
    expect(parseTabHash("#/sheet/bonds")).toEqual({ tab: "sheet", section: "relationships" });
    expect(parseTabHash("#/sheet/figure")).toEqual({ tab: "sheet", section: "physical" });
    expect(parseTabHash("#/sheet")).toEqual({ tab: "sheet", section: "overview" });
    expect(parseTabHash("#/sheet/bogus")).toEqual({ tab: "sheet", section: "overview" });
  });
});

describe("formatTabHash round-trips", () => {
  it("formats every route parseably", () => {
    for (const hash of ["#/summon", "#/portrait", "#/sheet/identity", "#/sheet/stats", "#/codex", "#/bibori"]) {
      expect(formatTabHash(parseTabHash(hash))).toBe(hash);
    }
  });
});

describe("adjacentRoutes", () => {
  it("walks summon -> portrait -> sheet sections -> codex -> bibori", () => {
    expect(adjacentRoutes({ tab: "summon", section: "overview" }).prev).toBeNull();
    expect(adjacentRoutes({ tab: "summon", section: "overview" }).next?.tab).toBe("portrait");
    expect(adjacentRoutes({ tab: "portrait", section: "overview" }).next).toEqual({ tab: "sheet", section: "overview" });
    expect(adjacentRoutes({ tab: "sheet", section: "stats" }).next?.tab).toBe("codex");
    expect(adjacentRoutes({ tab: "bibori", section: "overview" }).next).toBeNull();
  });
});
