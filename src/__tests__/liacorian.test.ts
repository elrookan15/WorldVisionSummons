import { describe, expect, it } from "vitest";
import {
  LIACORIAN_GREETINGS,
  LIACORIAN_PATHWAYS,
  buildFallbackArchivistNotes,
  parseArchivistNotes,
  pickSessionGreetingIndex,
  sheetForExport,
  withArchivistNotes,
} from "../lib/liacorian";
import { liacorianArchivistSystemInstruction } from "../lib/prompts/liacorianArchivist";

function fakeStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
}

describe("Liacorian entrance", () => {
  it("ships Jonathan's ten greetings and six pathways", () => {
    expect(LIACORIAN_GREETINGS).toHaveLength(10);
    expect(LIACORIAN_PATHWAYS).toHaveLength(6);
    for (const greeting of LIACORIAN_GREETINGS) {
      expect(greeting.stage.length).toBeGreaterThan(20);
      expect(greeting.speech).toContain("Liacorian Bibori");
    }
    for (const pathway of LIACORIAN_PATHWAYS) {
      expect(pathway.modeLabel.length).toBeGreaterThan(0);
      expect(pathway.seedLore.length).toBeGreaterThan(0);
    }
  });

  it("picks one greeting per session and keeps it stable", () => {
    const storage = fakeStorage();
    const first = pickSessionGreetingIndex(storage, () => 0.42);
    const second = pickSessionGreetingIndex(storage, () => 0.99);
    expect(second).toBe(first);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(LIACORIAN_GREETINGS.length);
  });

  it("ignores a corrupt stored greeting and survives broken storage", () => {
    const corrupt = fakeStorage({ worldvision_liacorian_greeting: "banana" });
    const index = pickSessionGreetingIndex(corrupt, () => 0);
    expect(index).toBe(0);

    const broken = {
      getItem: () => {
        throw new Error("private mode");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(pickSessionGreetingIndex(broken, () => 0.5)).toBe(5);
  });
});

describe("archivist notes parsing", () => {
  it("accepts well-formed notes and caps runaway fields", () => {
    const notes = parseArchivistNotes(
      {
        assessment: "*adjusts spectacles* A fine summon!",
        dnaReading: "Resolve towers; empathy trails.",
        marginNotes: { overview: "Noted!", stats: "x".repeat(5000) },
        tropeWarnings: ["One", "Two", "Three", "Four", "Five", "Six"],
        loreHooks: ["Suggestion: a debt comes due."],
        injectedField: "drop me",
      },
      "gemini",
    );
    expect(notes).not.toBeNull();
    expect(notes?.engine).toBe("gemini");
    expect(notes?.marginNotes.stats.length).toBeLessThanOrEqual(1200);
    expect(notes?.tropeWarnings).toHaveLength(5);
    expect(notes).not.toHaveProperty("injectedField");
  });

  it("rejects malformed notes instead of storing garbage", () => {
    expect(parseArchivistNotes(null, "gemini")).toBeNull();
    expect(parseArchivistNotes("a string", "gemini")).toBeNull();
    expect(parseArchivistNotes([], "gemini")).toBeNull();
    expect(parseArchivistNotes({ assessment: "only this" }, "gemini")).toBeNull();
    expect(
      parseArchivistNotes({ assessment: 42, dnaReading: "x" }, "gemini"),
    ).toBeNull();
  });
});

describe("split-brain invariant", () => {
  const sheet = {
    name: "Teasothwen",
    overview: { classRole: "Elven Vanguard" },
    stats: [{ key: "str", label: "Strength", value: 16, desc: "" }],
    equipment: { primaryWeapon: "Starfall Reapers" },
  };

  it("attaching notes leaves every structured field byte-identical", () => {
    const before = JSON.stringify(sheet);
    const notes = buildFallbackArchivistNotes(sheet);
    const annotated = withArchivistNotes(sheet, notes);

    expect(JSON.stringify(sheet)).toBe(before);
    const { archivistNotes: _notes, ...structured } = annotated;
    expect(JSON.stringify(structured)).toBe(before);
    expect(annotated.archivistNotes.engine).toBe("procedural");
  });

  it("clean export strips notes; opt-in export keeps them", () => {
    const annotated = withArchivistNotes(sheet, buildFallbackArchivistNotes(sheet));
    expect(sheetForExport(annotated, false)).not.toHaveProperty("archivistNotes");
    expect(sheetForExport(annotated, true)).toHaveProperty("archivistNotes");
    expect(sheetForExport(sheet, false)).toBe(sheet);
  });

  it("fallback notes read the sheet and invent no canon", () => {
    const notes = buildFallbackArchivistNotes({
      name: "Teasothwen",
      overview: { classRole: "Elven Vanguard" },
      signatureAttributes: { virtue: "Loyalty", vice: "Wrath" },
      stats: [
        { label: "Strength", value: 16 },
        { label: "Charisma", value: 9 },
      ],
    });
    expect(notes.assessment).toContain("Teasothwen");
    expect(notes.dnaReading).toContain("Strength");
    expect(notes.loreHooks[0].toLowerCase()).toContain("suggestion");
  });

  it("persona instruction enforces read-only sheet and suggestion-only hooks", () => {
    const instruction = liacorianArchivistSystemInstruction();
    expect(instruction).toContain("READ-ONLY");
    expect(instruction).toContain("never canon");
    expect(instruction).toContain("Liacorian Bibori");
  });
});
