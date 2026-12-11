import { useState } from "react";

/**
 * Wide banner art (2736×912, 3:1). The WebP is embedded as base64 inside an
 * SVG because the GitHub connector used to land this change cannot push
 * binary files; replace with a plain .webp asset (and update this src) when
 * committing via git directly. Fallback is the square logo art.
 */
const BANNER_SRC = "/brand/worldvision-summons-banner.svg";
const BANNER_FALLBACK_SRC = "/brand/worldvision-summons-logo.webp";

type BrandHeroBannerProps = {
  bg: string;
  accent: string;
  clash?: string;
};

/**
 * Full-viewport-width hero banner: the wide brand artwork stretches
 * edge-to-edge across the top of the page (object-cover).
 *
 * Crop safety: the carved title's top strokes sit at ~5% of the art's
 * height, so the image is top-anchored (object-position 50% 0%) — when
 * the height clamp makes the band wider than the art's 3:1 (viewport
 * >1800px), cover trims only the bottom (stairs/low smoke), never the
 * title. No parallax/overscale transform and no top blend gradient:
 * both ate into that 5% title margin and clipped the lettering where
 * the band meets the header. Height follows 3:1 between a mobile floor
 * (sides trim, title/portal centered) and a ceiling that keeps the
 * bottom crop at 1920px to ~6% of the art.
 */
export function BrandHeroBanner({ bg, accent, clash }: BrandHeroBannerProps) {
  const [src, setSrc] = useState(BANNER_SRC);
  const glow = clash || accent;

  return (
    <section
      className="brand-hero relative no-print w-full overflow-hidden"
      aria-label="WorldVision Summons official artwork"
      style={{
        backgroundColor: bg,
        // 3:1 art across the full width; floor keeps the mobile title
        // inside the side crop, ceiling keeps ultrawide from swallowing
        // the viewport while limiting bottom-only trim.
        height: "clamp(160px, 33.333vw, 600px)",
      }}
    >
      <img
        src={src}
        alt="WorldVision Summons — carved stone title above a rune-ringed cosmic portal, summoned spirit heroes, a yellow-orange vampire spirit beside a blue angel, and white spectral dragons in the smoke on both sides"
        width={2736}
        height={912}
        decoding="async"
        fetchPriority="high"
        draggable={false}
        onError={() => {
          if (src !== BANNER_FALLBACK_SRC) setSrc(BANNER_FALLBACK_SRC);
        }}
        className="brand-hero-banner absolute inset-0 block h-full w-full object-cover"
        style={{
          // Top-anchored: title can never be cropped; any vertical trim
          // comes off the stairs/low smoke at the bottom.
          objectPosition: "50% 0%",
        }}
      />

      {/* Theme glow wash, kept subtle so the art stays dominant */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: `radial-gradient(ellipse 62% 70% at 50% 46%, ${glow}26 0%, ${accent}14 48%, transparent 78%)`,
        }}
      />

      {/* Band → page blend (bottom only — a top blend fades the title) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-16"
        style={{ background: `linear-gradient(180deg, transparent 0%, ${bg} 100%)` }}
      />
    </section>
  );
}
