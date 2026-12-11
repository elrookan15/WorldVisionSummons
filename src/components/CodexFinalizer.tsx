import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { UiSheetData } from "../lib/sheetMapper";
import CodexPage from "./CodexPage";
import {
  CODEX_STYLES,
  codexStyleById,
  defaultCodexStyleForGenre,
  type CodexStyleId,
} from "../lib/codexStyles";
import { listSnapshots, mintSnapshot, normalizeSheet, pinPortrait, pinPortraitDownscaled, type CodexSnapshot } from "../lib/codex/finalizer";
import { armPdfTitle, exportSnapshotJson, exportSnapshotPdf, exportSnapshotPng } from "../lib/codex/export";
import { withWvsApiHeaders } from "../lib/apiClientHeaders";
import "../codex-finalizer.css";

type CodexFinalizerProps = {
  sheet: UiSheetData;
  portraitUrl: string | null;
  sourceKey?: string;
  onClose: () => void;
};

function openPreview(sheet: UiSheetData, portraitUrl: string | null, sourceKey: string): CodexSnapshot {
  const styleId = defaultCodexStyleForGenre(sheet.sheet_style);
  return {
    snapshotId: "draft",
    revision: 0,
    sourceKey,
    createdAt: "",
    contentHash: "",
    styleId,
    pageSize: "A4",
    character: normalizeSheet(sheet),
    assets: {
      portrait: { url: pinPortrait(portraitUrl), fallback: "sigil" },
      crest: { url: null, fallback: "sigil" },
      itemVignettes: {},
    },
  };
}

export default function CodexFinalizer({ sheet, portraitUrl, sourceKey = "current", onClose }: CodexFinalizerProps) {
  const [artifact, setArtifact] = useState<CodexSnapshot>(() => openPreview(sheet, portraitUrl, sourceKey));
  const [portraitBroken, setPortraitBroken] = useState(false);
  // Generated portraits exceed the snapshot pin cap; downscale so the plate
  // shows the hero portrait instead of the sigil placeholder.
  const [livePortrait, setLivePortrait] = useState<string | null>(() => pinPortrait(portraitUrl));
  const livePortraitPromise = useRef<Promise<string | null> | null>(null);
  useEffect(() => {
    if (pinPortrait(portraitUrl) || !portraitUrl) return;
    let cancelled = false;
    const pending = pinPortraitDownscaled(portraitUrl);
    livePortraitPromise.current = pending;
    void pending.then((pinned) => {
      if (!cancelled && pinned) setLivePortrait(pinned);
    });
    return () => {
      cancelled = true;
    };
  }, [portraitUrl]);
  const [exportNote, setExportNote] = useState("");
  const [exporting, setExporting] = useState(false);
  const plateRef = useRef<HTMLElement>(null);
  const locked = artifact.snapshotId !== "draft";
  const skin = codexStyleById(artifact.styleId);
  const publish = async (next: CodexSnapshot) => {
    setArtifact(next);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5_000);
    try {
      await fetch("/api/codex/snapshots", {
        method: "POST",
        headers: withWvsApiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(next),
        signal: controller.signal,
      });
    } catch {
      /* local revision remains the artifact */
    } finally {
      window.clearTimeout(timer);
    }
  };

  const choose = (id: CodexStyleId) => {
    if (locked) return;
    setArtifact((current) => ({ ...current, styleId: id }));
    setExportNote("");
  };

  const ensureLockedSnapshot = async (): Promise<CodexSnapshot> => {
    if (locked) return artifact;
    const pinnedPortrait =
      livePortrait ?? (await livePortraitPromise.current) ?? artifact.assets.portrait.url;
    const minted = await mintSnapshot({
      sheet: artifact.character,
      portraitUrl: pinnedPortrait,
      styleId: artifact.styleId,
      pageSize: artifact.pageSize,
      sourceKey: artifact.sourceKey,
    });
    await publish(minted);
    return minted;
  };

  const confirm = () => {
    if (locked || exporting) return;
    setExporting(true);
    setExportNote("Locking snapshot…");
    void ensureLockedSnapshot()
      .then(() => setExportNote(""))
      .catch(() => setExportNote("Snapshot lock failed. Your draft plate is unchanged."))
      .finally(() => setExporting(false));
  };

  const exportJson = () => {
    if (exporting) return;
    setExporting(true);
    setExportNote(locked ? "Preparing JSON…" : "Locking snapshot and preparing JSON…");
    void ensureLockedSnapshot()
      .then((snapshot) => {
        exportSnapshotJson(snapshot);
        setExportNote("JSON export downloaded.");
      })
      .catch(() => setExportNote("JSON export failed. Your draft plate is unchanged."))
      .finally(() => setExporting(false));
  };

  const exportPng = () => {
    if (exporting) return;
    if (!plateRef.current) {
      setExportNote("PNG export failed: the codex plate is not ready yet.");
      return;
    }
    const plate = plateRef.current;
    setExporting(true);
    setExportNote(locked ? "Rendering PNG…" : "Locking snapshot and rendering PNG…");
    void ensureLockedSnapshot()
      .then((snapshot) => exportSnapshotPng(plate, snapshot))
      .then(() => setExportNote("PNG export downloaded."))
      .catch((error: unknown) => {
        setExportNote(
          error instanceof Error
            ? `${error.message} Print PDF still uses this plate.`
            : "PNG export failed. Print PDF still uses this plate."
        );
      })
      .finally(() => setExporting(false));
  };

  const exportPdf = () => {
    if (exporting) return;
    setExporting(true);
    setExportNote(locked ? "Opening print dialog…" : "Locking snapshot and opening print dialog…");
    void ensureLockedSnapshot()
      .then((snapshot) => {
        armPdfTitle(snapshot);
        exportSnapshotPdf();
        setExportNote("");
      })
      .catch(() => setExportNote("Print PDF failed to open. Your draft plate is unchanged."))
      .finally(() => setExporting(false));
  };

  return (
    <div className="codex-finalizer" data-codex-page="final">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Shippori+Mincho&family=Special+Elite&family=UnifrakturMaguntia&display=swap" />
      <div className="codex-toolbar no-print">
        <button type="button" onClick={onClose}>Return to atelier</button>
        <button
          type="button"
          onClick={() => {
            if (locked) return;
            setArtifact((current) => ({ ...current, pageSize: current.pageSize === "A4" ? "US-Letter" : "A4" }));
          }}
        >{artifact.pageSize}</button>
        {locked ? (
          <span className="codex-lock" data-codex-revision={artifact.revision}>Revision {artifact.revision} · finalized {artifact.createdAt.slice(0, 10)}</span>
        ) : (
          <button type="button" onClick={confirm} disabled={exporting}>Lock snapshot</button>
        )}
        <button type="button" onClick={exportJson} disabled={exporting}>Export JSON</button>
        <button type="button" onClick={exportPng} disabled={exporting}>{exporting ? "Working…" : "Export PNG"}</button>
        <button type="button" onClick={exportPdf} disabled={exporting}>Print PDF</button>
        {locked ? (
          <label className="codex-lock">
            Revisions
            <select
              aria-label="Saved revisions"
              value={artifact.snapshotId}
              onChange={(event) => {
                const next = listSnapshots(artifact.sourceKey).find((row) => row.snapshotId === event.target.value);
                if (next) setArtifact(next);
              }}
            >
              {listSnapshots(artifact.sourceKey).map((row) => (
                <option key={row.snapshotId} value={row.snapshotId}>Revision {row.revision}</option>
              ))}
            </select>
          </label>
        ) : null}
        {exportNote ? <span className="codex-lock" role="status">{exportNote}</span> : null}
        {!locked && <div className="codex-picker" role="listbox" aria-label="Codex plate style">
          {CODEX_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              className="codex-swatch"
              role="option"
              aria-pressed={style.id === skin.id}
              disabled={locked}
              onClick={() => choose(style.id)}
            >
              <span
                className="codex-swatch-chip"
                style={{ "--swatch-ground": style.ground, "--swatch-ground2": style.ground2, "--swatch-accent": style.accent } as CSSProperties}
              />
              <strong>{style.name}</strong>
              <em>{style.mood}</em>
            </button>
          ))}
        </div>}
      </div>
      <CodexPage
        snapshot={artifact}
        plateRef={plateRef}
        portraitUrl={
          portraitBroken
            ? null
            : locked
              ? artifact.assets.portrait.url
              : (livePortrait ?? artifact.assets.portrait.url)
        }
        onPortraitError={() => setPortraitBroken(true)}
      />
    </div>
  );
}
