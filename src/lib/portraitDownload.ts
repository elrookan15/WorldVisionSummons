const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/bmp": "bmp",
};

export type PortraitDownloadTarget = {
  href: string;
  filename: string;
};

function safeBaseName(characterName: string): string {
  const cleaned = characterName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || "character";
}

function extensionForSource(src: string): string {
  const dataMime = /^data:([^;,]+)/i.exec(src)?.[1]?.toLowerCase();
  if (dataMime && MIME_EXTENSIONS[dataMime]) return MIME_EXTENSIONS[dataMime];

  try {
    const pathname = new URL(src, "https://worldvision.invalid").pathname;
    const extension = /\.([a-zA-Z0-9]{2,5})$/.exec(pathname)?.[1]?.toLowerCase();
    if (extension) return extension === "jpeg" ? "jpg" : extension;
  } catch {
    return "png";
  }
  return "png";
}

export function portraitDownloadTarget(
  src: string,
  characterName: string
): PortraitDownloadTarget {
  if (!src.trim()) throw new Error("No portrait image is available to download.");
  return {
    href: src,
    filename: `${safeBaseName(characterName)}-portrait.${extensionForSource(src)}`,
  };
}

function clickDownload(href: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/**
 * Download embedded/data/blob portraits directly. Remote portraits are fetched
 * into a blob when CORS allows; if that fails, open the image so the user can
 * save it manually instead of hitting a silent no-op.
 */
export async function downloadPortrait(
  src: string,
  characterName: string
): Promise<void> {
  const target = portraitDownloadTarget(src, characterName);

  if (src.startsWith("data:") || src.startsWith("blob:")) {
    clickDownload(target.href, target.filename);
    return;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(src, { signal: controller.signal });
    if (!response.ok) throw new Error(`Portrait download failed (${response.status}).`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      clickDownload(objectUrl, target.filename);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    }
  } catch {
    const opened = window.open(src, "_blank", "noopener,noreferrer");
    if (!opened) {
      throw new Error("Portrait download was blocked. Open the portrait image and save it manually.");
    }
  } finally {
    window.clearTimeout(timer);
  }
}
