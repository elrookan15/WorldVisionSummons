import React from "react";
import { BookMarked, RefreshCw } from "lucide-react";
import type { ArchivistNotes } from "../lib/liacorian";
import type { EntranceThemeTokens } from "./LiacorianEntrance";

interface Props {
  tokens: EntranceThemeTokens;
  notes: ArchivistNotes | null;
  visible: boolean;
  loading: boolean;
  error: string | null;
  includeInExport: boolean;
  canGenerate: boolean;
  onToggleVisible: () => void;
  onToggleExport: () => void;
  onGenerate: () => void;
}

const SECTION_LABELS: Record<string, string> = {
  overview: "Overview",
  physical: "Physical",
  lore: "Lore",
  abilities: "Abilities",
  equipment: "Gear",
  personality: "Psyche",
  relationships: "Bonds",
  stats: "Stats",
};

/**
 * Liacorian's margin notes: an annotation layer over a finished sheet.
 * Toggleable, excluded from export unless explicitly opted in, and
 * never a source of structured sheet data.
 */
export default function ArchivistNotesPanel({
  tokens: c,
  notes,
  visible,
  loading,
  error,
  includeInExport,
  canGenerate,
  onToggleVisible,
  onToggleExport,
  onGenerate,
}: Props) {
  return (
    <section
      aria-label="Liacorian's margin notes"
      className="rounded-[20px] border border-dashed p-5 md:p-6 no-print"
      style={{ backgroundColor: c.card, borderColor: c.accent }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <BookMarked className="w-5 h-5" style={{ color: c.accent }} />
          <h2 className="text-lg font-serif font-bold" style={{ color: c.text }}>
            Liacorian's Margin Notes
          </h2>
          {notes && (
            <span
              className="mono text-[9px] px-1.5 py-0.5 rounded border uppercase tracking-[0.1em]"
              style={{ borderColor: c.border, color: c.muted }}
            >
              {notes.engine === "gemini" ? "Archivist, live" : "Archivist, procedural"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onGenerate}
            disabled={loading || !canGenerate}
            className="mono text-[11px] px-3 h-8 rounded-full font-semibold border transition hover:scale-[1.02] disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
            style={{ borderColor: c.border, color: c.text }}
            title={canGenerate ? "Ask Liacorian to annotate this sheet" : "Summon or load a character first"}
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            {notes ? "Re-annotate" : "Annotate this sheet"}
          </button>
          <button
            type="button"
            onClick={onToggleVisible}
            aria-pressed={visible}
            className="mono text-[11px] px-3 h-8 rounded-full font-semibold border transition hover:scale-[1.02] cursor-pointer"
            style={{
              borderColor: c.border,
              color: visible ? c.accentText : c.muted,
              backgroundColor: visible ? c.accent : "transparent",
            }}
          >
            Notes {visible ? "on" : "off"}
          </button>
        </div>
      </div>

      {loading && (
        <p role="status" className="mt-3 text-[13px] italic animate-pulse" style={{ color: c.accent }}>
          *three quills scribble at once, spectacles sliding* Reading your
          summon cover to cover, sire — the margin is nearly full!
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[13px] leading-relaxed" style={{ color: c.text }}>
          {error}
        </p>
      )}

      {!notes && !loading && (
        <p className="mt-3 text-sm leading-relaxed" style={{ color: c.muted }}>
          No annotations yet. Summon a character and Liacorian will read the
          finished sheet and scribble in its margins — assessment, trope
          warnings, lore hooks. His notes never change the sheet itself.
        </p>
      )}

      {notes && visible && (
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <h3 className="mono text-[10px] tracking-[0.16em] uppercase font-semibold" style={{ color: c.accent }}>
              Archivist's Assessment
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: c.text }}>
              {notes.assessment}
            </p>
          </div>

          <div>
            <h3 className="mono text-[10px] tracking-[0.16em] uppercase font-semibold" style={{ color: c.accent }}>
              DNA Reading
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: c.text }}>
              {notes.dnaReading}
            </p>
          </div>

          {Object.keys(notes.marginNotes).length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {Object.entries(notes.marginNotes).map(([section, note]) => (
                <div
                  key={section}
                  className="p-3 rounded-[12px] border border-dashed"
                  style={{ borderColor: c.border, backgroundColor: c.card2 }}
                >
                  <span className="mono text-[9px] tracking-[0.14em] uppercase" style={{ color: c.accent }}>
                    {SECTION_LABELS[section] ?? section}
                  </span>
                  <p className="mt-1 text-[13px] leading-relaxed" style={{ color: c.text }}>
                    {note}
                  </p>
                </div>
              ))}
            </div>
          )}

          {notes.tropeWarnings.length > 0 && (
            <div>
              <h3 className="mono text-[10px] tracking-[0.16em] uppercase font-semibold" style={{ color: c.accent }}>
                Trope Check
              </h3>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {notes.tropeWarnings.map((warning, i) => (
                  <li key={i} className="text-sm leading-relaxed" style={{ color: c.text }}>
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {notes.loreHooks.length > 0 && (
            <div>
              <h3 className="mono text-[10px] tracking-[0.16em] uppercase font-semibold" style={{ color: c.accent }}>
                Lore Hooks — suggestions, never canon
              </h3>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {notes.loreHooks.map((hook, i) => (
                  <li key={i} className="text-sm leading-relaxed" style={{ color: c.text }}>
                    {hook}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: c.muted }}>
            <input
              type="checkbox"
              checked={includeInExport}
              onChange={onToggleExport}
              className="cursor-pointer"
            />
            Include margin notes in JSON copy and Google Sheets export
            (off by default — clean sheet exports data only)
          </label>
        </div>
      )}
    </section>
  );
}
