import { toBlob } from "html-to-image";
import type { CodexPageSize } from "./codexSnapshot";

export const CODEX_RASTER_TIMEOUT_MS = 20_000;

/** Print pixels at 300 DPI. A4 is 210×297 mm; US Letter is 8.5×11 in. */
export function codexPngPixels(pageSize: CodexPageSize): { width: number; height: number } {
  if (pageSize === "US-Letter") return { width: 2550, height: 3300 };
  return { width: 2480, height: 3508 };
}

/**
 * Rasterize the live Codex plate. Preview, print, and this PNG share that DOM.
 * Font/image embedding can stall inside html-to-image, so the export is bounded
 * and surfaces a timeout instead of appearing to hang forever.
 */
export async function rasterizeCodexSheet(
  node: HTMLElement,
  pageSize: CodexPageSize,
  timeoutMs: number = CODEX_RASTER_TIMEOUT_MS
): Promise<Blob> {
  const target = codexPngPixels(pageSize);
  const cssWidth = node.offsetWidth;
  if (cssWidth < 1) throw new Error("codex plate has no layout width");

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          `Codex PNG export timed out after ${Math.ceil(timeoutMs / 1000)}s. Try Print PDF, or retry after fonts and portrait finish loading.`
        )
      );
    }, timeoutMs);
  });

  try {
    const blob = await Promise.race([
      toBlob(node, {
        pixelRatio: target.width / cssWidth,
        // Cache-busting forces fresh font/image fetches during embedding and
        // is a known stall source; the live plate already has them loaded.
        cacheBust: false,
        backgroundColor: getComputedStyle(node).backgroundColor || "#2a2118",
      }),
      timeout,
    ]);
    if (!blob) throw new Error("codex png export produced an empty image");
    return blob;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
