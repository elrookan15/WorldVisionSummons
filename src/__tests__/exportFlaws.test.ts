import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

const toBlob = vi.fn();

vi.mock("html-to-image", () => ({ toBlob }));

describe("export flaw regressions", () => {
  it("times out codex rasterization instead of hanging forever", async () => {
    toBlob.mockReturnValue(new Promise(() => undefined));
    const { rasterizeCodexSheet } = await import("../lib/codexRaster");
    const node = { offsetWidth: 794 } as HTMLElement;
    vi.stubGlobal("getComputedStyle", () => ({ backgroundColor: "#111111" }));

    await expect(rasterizeCodexSheet(node, "A4", 5)).rejects.toThrow(/timed out/i);
    expect(toBlob).toHaveBeenCalledWith(
      node,
      expect.objectContaining({ cacheBust: false })
    );
    vi.unstubAllGlobals();
  });

  it("builds a portrait download from embedded image data", async () => {
    const { portraitDownloadTarget } = await import("../lib/portraitDownload");
    expect(
      portraitDownloadTarget("data:image/png;base64,AAAA", "Teasothwen / Vanguard")
    ).toEqual({
      href: "data:image/png;base64,AAAA",
      filename: "Teasothwen-Vanguard-portrait.png",
    });
    expect(
      portraitDownloadTarget("data:image/svg+xml;charset=utf-8,%3Csvg%3E", "Gelbinor")
    ).toEqual({
      href: "data:image/svg+xml;charset=utf-8,%3Csvg%3E",
      filename: "Gelbinor-portrait.svg",
    });
  });

  it("routes header export through the print-ready codex and exposes portrait download", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    expect(app).not.toContain("onClick={() => window.print()}");
    expect(app).toContain("Download Portrait");
    expect(app).toContain("downloadPortrait(portraitSrc, sheetData.name)");
  });

  it("lets finalizer exports lock the snapshot instead of staying disabled", async () => {
    const finalizer = await readFile(
      path.resolve("src/components/CodexFinalizer.tsx"),
      "utf8"
    );
    expect(finalizer).not.toContain("disabled={!locked}>Export JSON");
    expect(finalizer).not.toContain("disabled={!locked}>Export PNG");
    expect(finalizer).not.toContain("disabled={!locked}>Print PDF");
    expect(finalizer).toContain("ensureLockedSnapshot");
  });
});
