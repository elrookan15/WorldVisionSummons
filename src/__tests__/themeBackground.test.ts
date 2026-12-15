import { describe, expect, it } from "vitest";
import { compilePortraitPrompt } from "../lib/prompts/generators";
import { composePortraitPrompt } from "../lib/portraitPresets";
import { hasExplicitBackgroundInstruction, themeBackgroundDirective } from "../lib/themeBackgrounds";

describe("theme-matched final image background", () => {
  it("Samurai Era gets a varied samurai scene background by default", () => {
    const a = themeBackgroundDirective("Samurai Era", "Kenshiro");
    const b = themeBackgroundDirective("Samurai Era", "Yuki Onna of the Pine Pass");
    expect(a).toMatch(/Background \(Theme Engine: Samurai Era\)/);
    expect(a).toMatch(/samurai|ashigaru|village|castle|bamboo|battlefield/i);
    expect(a).not.toBe(b);
    const prompt = compilePortraitPrompt({ name: "Kenshiro", character_class: "Ronin", sheet_style: "Samurai Era" });
    expect(prompt).toContain("Background (Theme Engine: Samurai Era)");
    expect(prompt).toMatch(/background figures|distant figures|villagers|ashigaru/i);
  });

  it("8-Bit Retro gets pixel background, themes, and figures", () => {
    const prompt = compilePortraitPrompt({ name: "Silas", character_class: "Chiptune Adventurer", sheet_style: "8-Bit Retro RPG" });
    expect(prompt).toMatch(/8-bit|pixel/i);
    expect(prompt).toMatch(/pixel-art background|tile-based|sprite/i);
    expect(prompt).toMatch(/background figures|NPC sprites|pixel villagers|pixel monsters/i);
  });

  it("explicit user background instruction overrides theme default", () => {
    expect(hasExplicitBackgroundInstruction("background: a quiet beach at dawn")).toBe(true);
    expect(hasExplicitBackgroundInstruction("glowing sapphire runes")).toBe(false);
    const prompt = compilePortraitPrompt(
      { name: "Kenshiro", character_class: "Ronin", sheet_style: "Samurai Era" },
      "Samurai Era",
      { userInstruction: "Background: a quiet beach at dawn, no other people" },
    );
    expect(prompt).toContain("User background instruction overrides the Theme Engine default");
    expect(prompt).toContain("quiet beach at dawn");
    expect(prompt).not.toContain("Background (Theme Engine: Samurai Era)");
  });

  it("Portrait Studio compose applies theme background unless custom prompt sets one", () => {
    const themed = composePortraitPrompt({ characterName: "Kenshiro", sheetStyle: "Samurai Era" });
    expect(themed.prompt).toContain("Background (Theme Engine: Samurai Era)");
    const overridden = composePortraitPrompt({
      characterName: "Kenshiro", sheetStyle: "Samurai Era",
      customPrompt: "put her in front of a neon arcade",
    });
    expect(overridden.prompt).toContain("overrides the Theme Engine default");
    expect(overridden.prompt).not.toContain("Background (Theme Engine: Samurai Era)");
  });
});
