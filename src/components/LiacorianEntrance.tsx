import React, { useState } from "react";
import { BookOpen, Feather } from "lucide-react";
import {
  LIACORIAN_GREETINGS,
  LIACORIAN_LOADING_LINES,
  LIACORIAN_PATHWAYS,
  LIACORIAN_SKIP_STORAGE_KEY,
  pickSessionGreetingIndex,
  type LiacorianPathway,
} from "../lib/liacorian";

export interface EntranceThemeTokens {
  card: string;
  card2: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
}

interface Props {
  tokens: EntranceThemeTokens;
  selectedPathwayId: string | null;
  loading: boolean;
  onPathway: (pathway: LiacorianPathway) => void;
}

function readSkipTheatrics(): boolean {
  try {
    return localStorage.getItem(LIACORIAN_SKIP_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Liacorian's entrance: one greeting per session, the six pathways as
 * routing cards into the existing summon flow, and a remembered
 * skip-theatrics toggle. Display only — he never touches sheet data.
 */
export default function LiacorianEntrance({
  tokens: c,
  selectedPathwayId,
  loading,
  onPathway,
}: Props) {
  const [greetingIndex] = useState(() => {
    try {
      return pickSessionGreetingIndex(sessionStorage);
    } catch {
      return pickSessionGreetingIndex(null);
    }
  });
  const [skipTheatrics, setSkipTheatrics] = useState(readSkipTheatrics);

  const greeting = LIACORIAN_GREETINGS[greetingIndex];
  const loadingLine =
    LIACORIAN_LOADING_LINES[greetingIndex % LIACORIAN_LOADING_LINES.length];

  const toggleSkip = () => {
    setSkipTheatrics((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LIACORIAN_SKIP_STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* storage unavailable — toggle still applies this session */
      }
      return next;
    });
  };

  return (
    <section
      aria-label="Liacorian Bibori, Archivist of WorldVision Summons"
      className="rounded-[20px] border p-5 md:p-6"
      style={{ backgroundColor: c.card, borderColor: c.border }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: c.accent }} />
          <h2 className="text-lg font-serif font-bold" style={{ color: c.text }}>
            Liacorian Bibori, Archivist
          </h2>
        </div>
        <button
          type="button"
          onClick={toggleSkip}
          aria-pressed={skipTheatrics}
          className="mono text-[11px] px-3 h-8 rounded-full font-semibold border transition hover:scale-[1.02] cursor-pointer"
          style={{
            borderColor: c.border,
            color: skipTheatrics ? c.accentText : c.muted,
            backgroundColor: skipTheatrics ? c.accent : "transparent",
          }}
        >
          {skipTheatrics ? "Bring back the theatrics" : "Skip the theatrics"}
        </button>
      </div>

      {skipTheatrics ? (
        <p className="mt-3 text-sm leading-relaxed" style={{ color: c.text }}>
          The archive is quiet. Liacorian bows, spectacles steady, and steps
          aside. Choose a path, and we begin.
        </p>
      ) : (
        <div className="mt-3">
          <p className="text-[13px] italic leading-relaxed" style={{ color: c.muted }}>
            {greeting.stage}
          </p>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: c.text }}>
            “{greeting.speech}”
          </p>
        </div>
      )}

      {loading && (
        <p
          role="status"
          className="mt-3 text-[13px] italic leading-relaxed animate-pulse"
          style={{ color: c.accent }}
        >
          {skipTheatrics ? "Summoning…" : loadingLine}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
        {LIACORIAN_PATHWAYS.map((pathway, i) => {
          const selected = pathway.id === selectedPathwayId;
          return (
            <button
              key={pathway.id}
              type="button"
              onClick={() => onPathway(pathway)}
              aria-pressed={selected}
              className="text-left p-3.5 rounded-[14px] border transition hover:scale-[1.01] cursor-pointer"
              style={{
                backgroundColor: selected ? c.card2 : "transparent",
                borderColor: selected ? c.accent : c.border,
                color: c.text,
                boxShadow: selected ? `0 0 0 1px ${c.accent}` : "none",
              }}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-bold leading-tight">
                <Feather className="w-3.5 h-3.5 shrink-0" style={{ color: c.accent }} />
                {i + 1}. {pathway.title}
              </span>
              <span
                className="mono text-[10px] tracking-[0.12em] uppercase block mt-1.5"
                style={{ color: c.accent }}
              >
                {pathway.modeLabel}
              </span>
              <span className="text-xs leading-relaxed block mt-1" style={{ color: c.muted }}>
                {pathway.description}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mono text-[10px] mt-3" style={{ color: c.muted }}>
        A pathway seeds the summon parameters below — it never overwrites
        anything you have already typed.
      </p>
    </section>
  );
}
