import { useEffect, useRef, useState } from "react";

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
 * edge-to-edge across the top of the page (object-cover). Height follows
 * the art's 3:1 aspect, clamped so the title and edge dragons survive on
 * ultrawide (vertical crop biased toward the title) and mobile (taller
 * crop, sides trimmed, portal/title centered). Soft gradients blend the
 * band into the themed page background.
 */
export function BrandHeroBanner({ bg, accent, clash }: BrandHeroBannerProps) {
  const frameRef = useRef<HTMLElement | null>(null);
  const [parallaxY, setParallaxY] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [src, setSrc] = useState(BANNER_SRC);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setParallaxY(0);
      return;
    }
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = frameRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, -rect.top / Math.max(rect.height, 1)));
        setParallaxY(progress * 10);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduceMotion]);

  const glow = clash || accent;

  return (
    <section
      ref={frameRef}
      className="brand-hero relative no-print w-full overflow-hidden"
      aria-label="WorldVision Summons official artwork"
      style={{
        backgroundColor: bg,
        // 3:1 art across the full width; floor keeps mobile legible,
        // ceiling keeps ultrawide from swallowing the viewport.
        height: "clamp(200px, 33.333vw, 520px)",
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
          // Bias the crop toward the title/figures; stairs and low smoke
          // absorb the trim when the height clamp bites.
          objectPosition: "50% 38%",
          // Slight overscale so parallax never exposes an edge.
          transform: reduceMotion
            ? undefined
            : `translate3d(0, ${parallaxY}px, 0) scale(1.05)`,
          transition: reduceMotion ? undefined : "transform 90ms linear",
          willChange: reduceMotion ? undefined : "transform",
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

      {/* Band → page blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-8"
        style={{ background: `linear-gradient(180deg, ${bg} 0%, transparent 100%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-16"
        style={{ background: `linear-gradient(180deg, transparent 0%, ${bg} 100%)` }}
      />
    </section>
  );
}
