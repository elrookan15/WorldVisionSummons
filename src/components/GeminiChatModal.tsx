import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles, X, Send, Bot, User, Copy, Check, Shield, Activity,
  ChevronDown, BookOpen, Skull, Zap, Crown, Feather, Cog, Terminal,
  Eye, Truck, Sword, Flame, Award, Wand2, ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { LIACORIAN_PERSONAS, getPersonaById, type LiacorianPersona } from "../lib/liacorianPersonas";
import { parseCharacterProposal, type CharacterProposal } from "../lib/characterProposal";
import {
  applySuggestion,
  COACH_MODES,
  parseSuggestions,
  stripSuggestionBlocks,
  type CoachModeId,
  type GeneratorField,
  type GeneratorFields,
  type Suggestion,
} from "../lib/suggestions";
import { withWvsApiHeaders } from "../lib/apiClientHeaders";
import {
  buildAuditPrompt,
  buildDoctorPrompt,
  compileGuidedAnswers,
  findingFixProposal,
  GUIDED_QUESTIONS,
  guidedComplete,
  localConsistencyChecks,
  parseAuditFindings,
  parsePortraitTweak,
  stripAuditBlocks,
  stripPortraitTweakBlock,
  summarizeSheet,
  writePortraitTweak,
  type AuditFinding,
  type GuidedAnswers,
} from "../lib/ideaCoach";

interface Message {
  role: "user" | "model";
  text: string;
  groundingMetadata?: unknown;
}

interface GeminiChatModalProps {
  onClose: () => void;
  characterContext?: Record<string, unknown>;
  onApplyCharacter?: (proposal: CharacterProposal) => void;
  generatorFields?: GeneratorFields;
  onApplyField?: (field: GeneratorField, value: string) => void;
}

const PERSONA_ICONS: Record<string, LucideIcon> = {
  BookOpen,
  Shield,
  Skull,
  Zap,
  Crown,
  Feather,
  Cog,
  Terminal,
  Eye,
  Truck,
  Sword,
  Sparkles,
  Flame,
  Activity,
  Award,
};

function personaIcon(iconName: string): LucideIcon {
  return PERSONA_ICONS[iconName] ?? Bot;
}

export default function GeminiChatModal({ onClose, characterContext, onApplyCharacter, generatorFields, onApplyField }: GeminiChatModalProps) {
  const [selectedPersonaId, setSelectedPersonaId] = useState("archivist");
  const [showPersonaDrawer, setShowPersonaDrawer] = useState(false);
  const activePersona = getPersonaById(selectedPersonaId);
  const ActiveIcon = personaIcon(activePersona.avatarIcon);
  const panelRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: `Hail, summoner. I am ${activePersona.name}, ${activePersona.title}.\n\n"${activePersona.speechSample}"\n\nI am versed across all canons of fantasy lore, science fiction, ancient fairy tales, and tabletop D&D. Tell me: what manner of character or backstory shall we forge for your generator?`
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [localFindings, setLocalFindings] = useState<AuditFinding[] | null>(null);
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [guidedStep, setGuidedStep] = useState(0);
  const [guidedAnswers, setGuidedAnswers] = useState<GuidedAnswers>({});
  const [guidedFreeText, setGuidedFreeText] = useState("");
  const [tweakSentNotice, setTweakSentNotice] = useState<string | null>(null);
  const [coachMode, setCoachMode] = useState<CoachModeId>("brainstorm");
  // cardId -> previous field value, present only while that card is applied.
  const [appliedCards, setAppliedCards] = useState<Record<string, string>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSelectPersona = (persona: LiacorianPersona) => {
    setSelectedPersonaId(persona.id);
    setShowPersonaDrawer(false);
    setMessages((prev) => [
      ...prev,
      {
        role: "model",
        text: `[RESONATING WITH: ${persona.name.toUpperCase()} — ${persona.genre.toUpperCase()}]\n\n"${persona.speechSample}"\n\nTone: ${persona.tone}\n\nI am now channeling ${persona.name}. What character concept, tactical archetype, or backstory shall I weave for your generator?`
      }
    ]);
  };

  const handleSendText = async (textToSend: string, modeOverride?: CoachModeId) => {
    if (!textToSend.trim() || loading) return;

    const userMsg = textToSend.trim();
    setInput("");
    const newMessages: Message[] = [...messages, { role: "user", text: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("/api/summons/chat", {
        method: "POST",
        headers: withWvsApiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          messages: newMessages,
          characterContext,
          personaId: selectedPersonaId,
          coachMode: modeOverride ?? coachMode,
          stochasticSeed: Math.floor(Math.random() * 1000000)
        })
      });

      const data: unknown = await res.json().catch(() => ({}));
      const payload = data && typeof data === "object" ? data as Record<string, unknown> : {};
      if (!res.ok) {
        const detail = typeof payload.message === "string" && payload.message.trim()
          ? payload.message
          : `Codex link refused (${res.status}).`;
        setMessages([...newMessages, { role: "model", text: detail }]);
        return;
      }
      if (typeof payload.reply === "string" && payload.reply) {
        setMessages([...newMessages, { role: "model", text: payload.reply, groundingMetadata: payload.groundingMetadata }]);
      } else {
        setMessages([...newMessages, { role: "model", text: "The ether is silent at the moment. Repeat your directive." }]);
      }
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: "model", text: "Neural codex disruption. Transmitting fallback persona signal." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendText(input);
  };

  const copyTranscript = () => {
    const transcript = messages
      .map((m) => `[${m.role === "user" ? "SUMMONER" : activePersona.name.toUpperCase()}]: ${m.text}`)
      .join("\n\n");
    const write = async () => {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(transcript);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = transcript;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
    };
    write()
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => console.error("Failed to copy transcript:", err));
  };

  const sheetSummary = summarizeSheet(characterContext);

  const handleAudit = () => {
    // Instant offline checks first (guaranteed contradiction class), then the
    // model audit for depth. Both render as severity-tagged cards.
    setLocalFindings(localConsistencyChecks(sheetSummary));
    void handleSendText(buildAuditPrompt(sheetSummary));
  };

  const handleDoctor = () => {
    void handleSendText(buildDoctorPrompt(sheetSummary));
  };

  const handleGuidedAnswer = (value: string) => {
    const question = GUIDED_QUESTIONS[guidedStep];
    const next = { ...guidedAnswers, [question.id]: value };
    setGuidedAnswers(next);
    setGuidedFreeText("");
    if (guidedStep < GUIDED_QUESTIONS.length - 1) setGuidedStep(guidedStep + 1);
  };

  const handleGuidedFinish = (sendToModel: boolean) => {
    const { proposal, chatPrompt } = compileGuidedAnswers(guidedAnswers);
    setGuidedOpen(false);
    setGuidedStep(0);
    if (sendToModel) {
      void handleSendText(chatPrompt);
    } else if (onApplyCharacter) {
      onApplyCharacter(proposal);
      setAppliedNotice(`Applied guided concept "${proposal.name}" to the character sheet — every section populated!`);
      setTimeout(() => setAppliedNotice(null), 3000);
    }
  };

  const handleApplyFindingFix = (finding: AuditFinding) => {
    const proposal = findingFixProposal(finding);
    if (!proposal || !onApplyCharacter) return;
    onApplyCharacter(proposal);
    setAppliedNotice(`Fix applied to ${finding.fixField}!`);
    setTimeout(() => setAppliedNotice(null), 3000);
  };

  const handleSendTweakToStudio = (tweak: string) => {
    writePortraitTweak(tweak, sheetSummary.name);
    setTweakSentNotice("Tweak saved — open Portrait Studio and it will be in the prompt field.");
    setTimeout(() => setTweakSentNotice(null), 4000);
  };

  const handleApplyToGenerator = (proposal: CharacterProposal) => {
    if (!onApplyCharacter) return;
    onApplyCharacter(proposal);
    setAppliedNotice(`Applied "${proposal.name}" to the character sheet — every section populated!`);
    setTimeout(() => setAppliedNotice(null), 3000);
  };

  const handleApplyCard = (card: Suggestion) => {
    if (!onApplyField || !generatorFields) return;
    const applied = applySuggestion(generatorFields, card);
    onApplyField(card.field, applied.next[card.field]);
    setAppliedCards((prev) => ({ ...prev, [card.id]: applied.previous }));
  };

  const handleUndoCard = (card: Suggestion) => {
    if (!onApplyField) return;
    const previous = appliedCards[card.id];
    if (previous === undefined) return;
    onApplyField(card.field, previous);
    setAppliedCards((prev) => {
      const next = { ...prev };
      delete next[card.id];
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Liacorian Bibori — World Master chat"
        className="bg-stone-950 border border-amber-500/40 rounded-2xl w-full max-w-4xl h-[92vh] max-h-[850px] flex flex-col shadow-[0_0_60px_rgba(245,158,11,0.25)] overflow-hidden relative"
        onClick={(event) => event.stopPropagation()}
      >
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <img
            src="/brand/liacorian-bibori-world-master.svg"
            alt=""
            className="h-full w-full object-cover object-center opacity-75"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-stone-950/55 via-stone-950/45 to-stone-950/72" />
        </div>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {appliedNotice && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-stone-950 px-4 py-2 rounded-full font-mono text-xs font-bold shadow-2xl flex items-center gap-2 animate-bounce">
            <Check className="w-4 h-4" />
            <span>{appliedNotice}</span>
          </div>
        )}

        <div className="bg-gradient-to-r from-stone-950/92 via-stone-900/90 to-stone-950/92 backdrop-blur-sm border-b border-stone-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center border shadow-inner shrink-0"
              style={{
                backgroundColor: `${activePersona.themeColor}20`,
                borderColor: `${activePersona.themeColor}60`,
                color: activePersona.themeColor
              }}
            >
              <ActiveIcon className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-lg font-bold text-amber-100 tracking-wide truncate">
                Liacorian Bibori — World Master
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-mono text-sm font-bold text-stone-100 tracking-wider truncate">
                  {activePersona.name}
                </h3>
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded-full border truncate"
                  style={{
                    backgroundColor: `${activePersona.themeColor}15`,
                    borderColor: `${activePersona.themeColor}40`,
                    color: activePersona.themeColor
                  }}
                >
                  {activePersona.genre}
                </span>
              </div>
              <p className="text-[11px] text-stone-400 font-sans truncate max-w-md hidden sm:block mt-0.5">
                {activePersona.title} • <span className="italic opacity-80">{activePersona.tone}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPersonaDrawer(!showPersonaDrawer)}
              className="px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-sm hover:scale-105 active:scale-95"
              style={{
                backgroundColor: `${activePersona.themeColor}20`,
                borderColor: `${activePersona.themeColor}70`,
                color: activePersona.themeColor
              }}
              title="Switch between 15 lore specialist personas"
              aria-expanded={showPersonaDrawer}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Personas (15)</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPersonaDrawer ? "rotate-180" : ""}`} />
            </button>
            <button
              type="button"
              onClick={copyTranscript}
              title="Copy conversation transcript"
              className="p-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-400 hover:text-stone-200 transition-colors flex items-center gap-1 text-xs font-mono"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden lg:inline">{copied ? "Copied" : "Transcript"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 flex items-center justify-center text-stone-400 hover:text-stone-200 transition-colors"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showPersonaDrawer && (
          <div className="bg-stone-900/95 border-b border-stone-800 p-4 max-h-[340px] overflow-y-auto animate-fadeIn shrink-0 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-3 border-b border-stone-800/80 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="font-mono text-xs font-bold text-stone-200 uppercase tracking-wider">
                  Select a lore specialist persona (15 available)
                </span>
              </div>
              <span className="text-[11px] font-sans text-stone-400">
                Click any persona to adopt their voice, lore expertise & starter prompts
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {LIACORIAN_PERSONAS.map((p) => {
                const isSelected = p.id === selectedPersonaId;
                const PIcon = personaIcon(p.avatarIcon);
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => handleSelectPersona(p)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 group ${
                      isSelected
                        ? "ring-2 ring-offset-1 ring-offset-stone-950 shadow-lg scale-[1.01]"
                        : "hover:bg-stone-800/80 hover:border-stone-700"
                    }`}
                    style={{
                      backgroundColor: isSelected ? `${p.themeColor}18` : "#141416",
                      borderColor: isSelected ? p.themeColor : "#26262a"
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${p.themeColor}20`,
                        borderColor: `${p.themeColor}50`,
                        color: p.themeColor
                      }}
                    >
                      <PIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-stone-100 truncate group-hover:text-amber-300">
                          {p.name}
                        </span>
                        {isSelected && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded font-black text-amber-400 bg-amber-400/20">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-amber-400/90 font-mono truncate">{p.genre}</div>
                      <div className="text-[10px] text-stone-400 font-sans line-clamp-1 mt-0.5">{p.tagline}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-stone-950/45">
          {messages.map((m, idx) => {
            const proposal = m.role === "model" ? parseCharacterProposal(m.text) : null;
            const findings = m.role === "model" ? parseAuditFindings(m.text) : [];
            const tweak = m.role === "model" ? parsePortraitTweak(m.text) : null;
            const cards = m.role === "model" ? parseSuggestions(m.text) : [];
            const displayText = stripSuggestionBlocks(stripPortraitTweakBlock(stripAuditBlocks(m.text)));
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-md ${
                    m.role === "user"
                      ? "bg-amber-600/20 border-amber-500/40 text-amber-300"
                      : "border-stone-700 text-amber-400"
                  }`}
                  style={m.role === "model" ? {
                    backgroundColor: `${activePersona.themeColor}20`,
                    borderColor: `${activePersona.themeColor}50`,
                    color: activePersona.themeColor
                  } : {}}
                >
                  {m.role === "user" ? <User className="w-4 h-4" /> : <ActiveIcon className="w-4 h-4" />}
                </div>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm font-sans ${
                  m.role === "user"
                    ? "bg-amber-600 text-stone-950 font-medium rounded-tr-none shadow-md"
                    : "bg-stone-900/90 border border-stone-800 text-stone-200 rounded-tl-none shadow-xl"
                }`}>
                  <p className="leading-relaxed whitespace-pre-wrap">{displayText}</p>
                  {proposal && (
                    <div className="mt-4 pt-3 border-t border-stone-700/80 bg-stone-950/80 rounded-xl p-3.5 border">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>Liacorian Character Blueprint</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {proposal.style}
                        </span>
                      </div>
                      <div className="text-base font-bold text-stone-100 font-serif mb-0.5">
                        {proposal.name}
                      </div>
                      <div className="text-xs font-mono text-amber-400/90 mb-2">
                        Class: {proposal.classRole}
                      </div>
                      {proposal.lore && (
                        <p className="text-xs text-stone-300 leading-relaxed italic mb-2">
                          "{proposal.lore}"
                        </p>
                      )}
                      {proposal.inventory && (
                        <div className="text-[11px] font-mono text-stone-400 mb-3 bg-stone-900/90 p-2 rounded-lg border border-stone-800">
                          <span className="text-stone-300 font-bold uppercase">Gear:</span> {proposal.inventory}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleApplyToGenerator(proposal)}
                        className="w-full py-2 px-3 rounded-lg font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md hover:scale-[1.02] active:scale-98"
                        style={{ backgroundColor: "#c9a227", color: "#181102" }}
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>Apply Blueprint to Character Sheet</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {findings.length > 0 && (
                    <div className="mt-4 flex flex-col gap-2">
                      {findings.map((f, fi) => (
                        <div key={fi} className="bg-stone-950/80 rounded-xl p-3 border border-stone-700/80">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded ${f.severity === "contradiction" ? "bg-red-500/20 text-red-300 border border-red-500/40" : f.severity === "gap" ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "bg-violet-500/20 text-violet-300 border border-violet-500/40"}`}>{f.severity}</span>
                            <span className="text-xs font-bold text-stone-100">{f.title}</span>
                          </div>
                          <p className="text-xs text-stone-300 leading-relaxed">{f.detail}</p>
                          {f.fixField && f.fixValue && onApplyCharacter && (
                            <button type="button" onClick={() => handleApplyFindingFix(f)}
                              className="mt-2 px-2.5 py-1 rounded-lg bg-amber-500 text-stone-950 text-[11px] font-mono font-bold hover:bg-amber-400 transition">
                              Apply fix to {f.fixField}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {tweak && (
                    <div className="mt-4 bg-stone-950/80 rounded-xl p-3 border border-amber-500/30">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 mb-1">Portrait prompt tweak</div>
                      <p className="text-xs text-stone-200 leading-relaxed italic">"{tweak}"</p>
                      <button type="button" onClick={() => handleSendTweakToStudio(tweak)}
                        className="mt-2 px-2.5 py-1 rounded-lg bg-amber-500 text-stone-950 text-[11px] font-mono font-bold hover:bg-amber-400 transition">
                        Send to Portrait Studio
                      </button>
                      {tweakSentNotice && <div className="mt-2 text-[11px] text-emerald-300">{tweakSentNotice}</div>}
                    </div>
                  )}
                  {cards.length > 0 && onApplyField && (
                    <div className="mt-3 flex flex-col gap-1.5">
                      {cards.map((card) => {
                        const isApplied = appliedCards[card.id] !== undefined;
                        return (
                          <div key={card.id} className="flex items-center gap-2 bg-stone-950/80 border border-stone-800 rounded-lg px-2.5 py-1.5">
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-400 shrink-0 w-16">
                              {card.label}
                            </span>
                            <span className="text-xs text-stone-200 flex-1 min-w-0 line-clamp-2">{card.value}</span>
                            {isApplied ? (
                              <button
                                type="button"
                                onClick={() => handleUndoCard(card)}
                                className="shrink-0 px-2 py-1 rounded-md text-[10px] font-mono font-bold bg-stone-800 text-stone-300 border border-stone-700 hover:bg-stone-700 transition"
                              >
                                Undo
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleApplyCard(card)}
                                className="shrink-0 px-2 py-1 rounded-md text-[10px] font-mono font-bold transition hover:opacity-90"
                                style={{ backgroundColor: "#c9a227", color: "#181102" }}
                              >
                                Apply
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {m.groundingMetadata ? (
                    <div className="mt-3 pt-2 border-t border-stone-800 text-xs font-mono text-amber-400/80">
                      <div className="flex items-center gap-1.5 font-semibold text-[10px] uppercase tracking-wider text-amber-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        Neural Grounding Verified
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl border flex items-center justify-center"
                style={{
                  backgroundColor: `${activePersona.themeColor}20`,
                  borderColor: `${activePersona.themeColor}50`,
                  color: activePersona.themeColor
                }}
              >
                <Activity className="w-4 h-4 animate-spin" />
              </div>
              <div
                className="bg-stone-900/90 border border-stone-800 rounded-2xl rounded-tl-none px-4 py-3 text-xs font-mono flex items-center gap-2"
                style={{ color: activePersona.themeColor }}
              >
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-3 animate-pulse" style={{ backgroundColor: activePersona.themeColor }}></span>
                  <span className="w-1.5 h-5 animate-pulse delay-75" style={{ backgroundColor: activePersona.themeColor }}></span>
                  <span className="w-1.5 h-2 animate-pulse delay-150" style={{ backgroundColor: activePersona.themeColor }}></span>
                  <span className="w-1.5 h-4 animate-pulse delay-200" style={{ backgroundColor: activePersona.themeColor }}></span>
                </div>
                <span>{activePersona.name} is weaving your character canon...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="px-4 py-2 bg-stone-950 border-t border-stone-800 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">Idea Coach</span>
          <button type="button" onClick={handleAudit} disabled={loading}
            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-mono border border-stone-700 disabled:opacity-50 transition">
            Audit sheet
          </button>
          <button type="button" onClick={() => { setGuidedOpen(!guidedOpen); setGuidedStep(0); }} disabled={loading}
            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-mono border border-stone-700 disabled:opacity-50 transition">
            Guided creation
          </button>
          <button type="button" onClick={handleDoctor} disabled={loading}
            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-mono border border-stone-700 disabled:opacity-50 transition">
            Portrait prompt doctor
          </button>
        </div>

        {localFindings !== null && (
          <div className="px-4 py-2.5 bg-stone-900/60 border-t border-stone-800 shrink-0 max-h-[180px] overflow-y-auto">
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-1.5">Instant consistency check</div>
            {localFindings.length === 0 ? (
              <div className="text-xs text-emerald-300">No contradictions or empty-core gaps found locally. Model audit incoming for depth.</div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {localFindings.map((f, fi) => (
                  <div key={fi} className="flex items-start gap-2 text-xs">
                    <span className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${f.severity === "contradiction" ? "bg-red-500/20 text-red-300 border border-red-500/40" : "bg-amber-500/20 text-amber-300 border border-amber-500/40"}`}>{f.severity}</span>
                    <span className="text-stone-300"><strong className="text-stone-100">{f.title}.</strong> {f.detail}</span>
                    {f.fixField && f.fixValue && onApplyCharacter && (
                      <button type="button" onClick={() => handleApplyFindingFix(f)}
                        className="px-2 py-0.5 rounded bg-amber-500 text-stone-950 text-[10px] font-mono font-bold shrink-0 hover:bg-amber-400 transition">
                        Apply fix
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {guidedOpen && (
          <div className="px-4 py-3 bg-stone-900/60 border-t border-stone-800 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                Guided creation — question {Math.min(guidedStep + 1, GUIDED_QUESTIONS.length)} of {GUIDED_QUESTIONS.length}
              </span>
              <button type="button" onClick={() => setGuidedOpen(false)} className="text-stone-400 hover:text-stone-200 text-xs font-mono">Close</button>
            </div>
            {!guidedComplete(guidedAnswers) ? (
              <div>
                <div className="text-sm text-stone-100 font-sans mb-2">{GUIDED_QUESTIONS[guidedStep].prompt}</div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {GUIDED_QUESTIONS[guidedStep].options.map((opt) => (
                    <button key={opt} type="button" onClick={() => handleGuidedAnswer(opt)}
                      className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs border border-stone-700 transition">
                      {opt}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" value={guidedFreeText} onChange={(e) => setGuidedFreeText(e.target.value)}
                    placeholder="…or write your own answer"
                    className="flex-1 bg-stone-900 border border-stone-800 rounded-lg px-3 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-amber-500" />
                  <button type="button" disabled={!guidedFreeText.trim()} onClick={() => handleGuidedAnswer(guidedFreeText.trim())}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-mono font-bold disabled:opacity-50">
                    Next
                  </button>
                  {guidedStep > 0 && (
                    <button type="button" onClick={() => setGuidedStep(guidedStep - 1)}
                      className="px-3 py-1.5 rounded-lg bg-stone-800 text-stone-300 text-xs font-mono border border-stone-700">
                      Back
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-sm text-stone-100 font-sans mb-1">
                  Concept compiled: <strong>{compileGuidedAnswers(guidedAnswers).proposal.name}</strong> — {compileGuidedAnswers(guidedAnswers).proposal.style}
                </div>
                <p className="text-xs text-stone-400 italic mb-2">{compileGuidedAnswers(guidedAnswers).proposal.lore}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => handleGuidedFinish(true)} disabled={loading}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-mono font-bold disabled:opacity-50">
                    Forge with {activePersona.name} (name + gear)
                  </button>
                  <button type="button" onClick={() => handleGuidedFinish(false)}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 text-stone-200 text-xs font-mono border border-stone-700">
                    Apply concept as-is
                  </button>
                  <button type="button" onClick={() => { setGuidedAnswers({}); setGuidedStep(0); }}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 text-stone-400 text-xs font-mono border border-stone-700">
                    Start over
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="px-4 pt-2.5 bg-stone-900/80 border-t border-stone-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0" role="group" aria-label="Idea Coach modes">
          <span className="text-[10px] font-mono uppercase tracking-wider shrink-0 font-bold text-amber-400">Coach:</span>
          {COACH_MODES.map((mode) => (
            <button
              type="button"
              key={mode.id}
              disabled={loading}
              onClick={() => {
                setCoachMode(mode.id);
                void handleSendText(mode.starter, mode.id);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-mono whitespace-nowrap border transition disabled:opacity-50 ${
                coachMode === mode.id
                  ? "bg-amber-500 text-stone-950 border-amber-400 font-bold"
                  : "bg-stone-800/90 text-stone-300 border-stone-700/60 hover:bg-stone-700"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="px-4 py-2.5 bg-stone-900/80 border-t border-stone-800 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
          <span
            className="text-[10px] font-mono uppercase tracking-wider shrink-0 flex items-center gap-1 font-bold"
            style={{ color: activePersona.themeColor }}
          >
            <Sparkles className="w-3 h-3" /> {activePersona.name}'s Prompts:
          </span>
          {activePersona.starterPills.map((pill) => (
            <button
              type="button"
              key={pill}
              onClick={() => handleSendText(pill)}
              disabled={loading}
              className="px-2.5 py-1 rounded-lg bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-amber-200 text-xs whitespace-nowrap border border-stone-700/60 transition disabled:opacity-50"
            >
              {pill}
            </button>
          ))}
        </div>

        <form onSubmit={handleSend} className="p-3 sm:p-4 bg-stone-950 border-t border-stone-800 flex items-center gap-2 sm:gap-3 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${activePersona.name} to suggest characters, backstories, or hooks...`}
            className="flex-1 bg-stone-900 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-200 focus:outline-none focus:border-amber-500 font-sans"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="disabled:opacity-50 disabled:cursor-not-allowed px-5 py-3 rounded-xl font-bold font-mono text-xs flex items-center gap-2 shadow-lg transition-all shrink-0 hover:opacity-90 active:scale-95"
            style={{
              backgroundColor: activePersona.themeColor,
              color: "#0a0a0c"
            }}
          >
            <span>Consult</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
