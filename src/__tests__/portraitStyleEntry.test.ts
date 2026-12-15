import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("portrait style entry and Liacorian World Master", () => {
  it("exposes a visible summoner-sheet entry that opens Portrait Studio at STYLE", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    const studio = await readFile(
      path.resolve("src/components/ImageEditorModal.tsx"),
      "utf8"
    );

    expect(app).toContain("Portrait Style —");
    expect(app).toContain('openPortraitStudio("style")');
    expect(app).toContain("initialSection={imageEditorInitialSection}");
    // The established hero-portrait Edit path remains a plain studio open.
    expect(app).toContain("onClick={() => openPortraitStudio()}");
    expect(studio).toContain('initialSection?: "style"');
    expect(studio).toContain("styleSectionRef.current?.scrollIntoView");
  });

  it("renames the chat entry and panel without removing personas or Apply", async () => {
    const app = await readFile(path.resolve("src/App.tsx"), "utf8");
    const chat = await readFile(
      path.resolve("src/components/GeminiChatModal.tsx"),
      "utf8"
    );
    const asset = await stat(
      path.resolve("public/brand/liacorian-bibori-world-master.svg")
    );

    expect(app).toContain("Liacorian Bibori — World Master");
    expect(app).not.toContain("Ask Federov AI");
    expect(chat).toContain("Liacorian Bibori — World Master");
    expect(chat).toContain("/brand/liacorian-bibori-world-master.svg");
    expect(chat).toContain("opacity-75");
    expect(chat).toContain("from-stone-950/55 via-stone-950/45 to-stone-950/72");
    expect(chat).toContain("FEDEROV_PERSONAS.map");
    expect(chat).toContain("Apply Blueprint to Worldvision Generator");
    expect(asset.size).toBeGreaterThan(100_000);
  });
});
