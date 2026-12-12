import { afterEach, describe, expect, it, beforeEach } from "vitest";
import {
  buildAuditPrompt,
  buildDoctorPrompt,
  compileGuidedAnswers,
  consumePortraitTweak,
  findingFixProposal,
  GUIDED_QUESTIONS,
  guidedComplete,
  localConsistencyChecks,
  parseAuditFindings,
  parsePortraitTweak,
  stripAuditBlocks,
  summarizeSheet,
  writePortraitTweak,
  type SheetSummary,
} from "../lib/ideaCoach";

const pacifistSheet: SheetSummary = {
  name: "Sister Wren",
  classRole: "Field medic",
  style: "Gothic Dark Fantasy",
  lore: "A sworn pacifist who refuses to kill after the siege of Hollowmere.",
  inventory: "Executioner axe, bandages, bone rosary",
  traits: "virtue: mercy",
};

describe("B3 audit", () => {
  it("seeded contradiction: pacifist lore + executioner axe is flagged locally", () => {
    const findings = localConsistencyChecks(pacifistSheet);
    const contradiction = findings.find((f) => f.severity === "contradiction");
    expect(contradiction).toBeDefined();
    expect(contradiction?.detail).toContain("axe");
    // Fix removes the axe, keeps the rest of the kit.
    expect(contradiction?.fixField).toBe("inventory");
    expect(contradiction?.fixValue?.toLowerCase()).not.toContain("axe");
    expect(contradiction?.fixValue).toContain("bandages");
  });

  it("clean sheet produces no local findings", () => {
    const clean: SheetSummary = {
      name: "Kael", classRole: "Monster hunter", style: "High Fantasy",
      lore: "Tracks beasts for coin and guilt in equal measure.",
      inventory: "Silver sword, snares", traits: "",
    };
    expect(localConsistencyChecks(clean)).toEqual([]);
  });

  it("empty lore/inventory are gaps, not invented content", () => {
    const findings = localConsistencyChecks({ name: "", classRole: "", style: "", lore: "", inventory: "", traits: "" });
    expect(findings.map((f) => f.severity)).toEqual(["gap", "gap"]);
  });

  it("parses model audit blocks with fix-apply", () => {
    const reply = [
      "Here is my audit.",
      "[AUDIT]",
      "Severity: contradiction",
      "Title: Pacifist with an executioner axe",
      "Detail: Lore swears nonviolence; inventory carries an executioner axe.",
      "FixField: inventory",
      "Fix: Bandages, bone rosary, traveler's staff",
      "[/AUDIT]",
      "[AUDIT]",
      "Severity: cliche",
      "Title: Orphaned chosen one",
      "Detail: The wound is the genre default with no specific cost.",
      "[/AUDIT]",
    ].join("\n");
    const findings = parseAuditFindings(reply);
    expect(findings).toHaveLength(2);
    expect(findings[0].severity).toBe("contradiction");
    expect(findingFixProposal(findings[0])?.inventory).toContain("rosary");
    expect(findingFixProposal(findings[1])).toBeNull();
    expect(stripAuditBlocks(reply)).toBe("Here is my audit.");
  });

  it("malformed audit output degrades gracefully", () => {
    expect(parseAuditFindings("no blocks here")).toEqual([]);
    expect(parseAuditFindings("[AUDIT]\nSeverity: banana\n[/AUDIT]")).toEqual([]);
    expect(parseAuditFindings("[AUDIT]\nSeverity: gap\nTitle: only title\n[/AUDIT]")).toEqual([]);
    expect(parseAuditFindings("")).toEqual([]);
  });

  it("audit prompt carries the sheet and the block contract", () => {
    const prompt = buildAuditPrompt(pacifistSheet);
    expect(prompt).toContain("Sister Wren");
    expect(prompt).toContain("Executioner axe");
    expect(prompt).toContain("[AUDIT]");
  });

  it("summarizeSheet normalizes App characterContext shapes", () => {
    const summary = summarizeSheet({
      character_name: "Wren",
      overview: { classRole: "Medic" },
      lore: { backstory: "Pacifist." },
      equipment: { weapons: "Axe" },
      signature_attributes: { virtue: "mercy", vice: "" },
    });
    expect(summary.name).toBe("Wren");
    expect(summary.classRole).toBe("Medic");
    expect(summary.lore).toBe("Pacifist.");
    expect(summary.inventory).toBe("Axe");
    expect(summary.traits).toContain("virtue: mercy");
    expect(summarizeSheet(undefined).name).toBe("");
  });
});

describe("B4 guided Q&A", () => {
  it("five questions, completeness gate", () => {
    expect(GUIDED_QUESTIONS).toHaveLength(5);
    expect(guidedComplete({})).toBe(false);
    expect(guidedComplete({
      genre: "Cyberpunk", role: "Shadow operative", wound: "Betrayed",
      want: "Truth", quirk: "Hums",
    })).toBe(true);
  });

  it("compiles answers into an applyable proposal + model prompt", () => {
    const { proposal, chatPrompt } = compileGuidedAnswers({
      genre: "Gothic Dark Fantasy",
      role: "Monster hunter",
      wound: "Survived what their family did not",
      want: "Revenge, served precisely",
      quirk: "Collects enemy insignia",
    });
    expect(proposal.classRole).toBe("Monster hunter");
    expect(proposal.style).toBe("Gothic Dark Fantasy");
    expect(proposal.lore).toContain("Wound:");
    expect(proposal.lore).toContain("Collects enemy insignia");
    expect(chatPrompt).toContain("[CHARACTER_PROPOSAL]");
    expect(chatPrompt).toContain("Monster hunter");
  });

  it("partial answers still compile with honest defaults", () => {
    const { proposal } = compileGuidedAnswers({ role: "Field medic" });
    expect(proposal.style).toBe("High Fantasy");
    expect(proposal.lore).toBe("");
  });
});

describe("B4 portrait prompt doctor", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const memory = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
      clear: () => { store.clear(); },
    };
    globalThis.localStorage = memory as unknown as Storage;
  });
  afterEach(() => { Reflect.deleteProperty(globalThis, "localStorage"); });

  it("doctor prompt demands material/dominant-feature/not-X discipline", () => {
    const prompt = buildDoctorPrompt(pacifistSheet);
    expect(prompt).toContain("[PORTRAIT_TWEAK]");
    expect(prompt).toContain("dominant visual feature");
  });

  it("parses tweak block, rejects absence", () => {
    expect(parsePortraitTweak("Diagnosis.\n[PORTRAIT_TWEAK]\nmatte black plate, blue rune script dominant, not polished silver\n[/PORTRAIT_TWEAK]"))
      .toContain("matte black plate");
    expect(parsePortraitTweak("no tweak")).toBeNull();
    expect(parsePortraitTweak("[PORTRAIT_TWEAK]  [/PORTRAIT_TWEAK]")).toBeNull();
  });

  it("handoff round-trips once, then clears", () => {
    writePortraitTweak("glowing emerald runes dominant", "Teasothwen", 1000);
    const got = consumePortraitTweak(2000);
    expect(got?.tweak).toContain("emerald");
    expect(got?.characterName).toBe("Teasothwen");
    expect(consumePortraitTweak(2000)).toBeNull();
  });

  it("stale or malformed handoff is dropped", () => {
    writePortraitTweak("old tweak", "X", 0);
    expect(consumePortraitTweak(31 * 60 * 1000)).toBeNull();
    localStorage.setItem("wvs.portraitPromptTweak", "{not json");
    expect(consumePortraitTweak()).toBeNull();
  });
});
