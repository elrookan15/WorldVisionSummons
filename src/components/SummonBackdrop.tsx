/**
 * Faint fantasy-landscape backdrop for the Summon tab only.
 *
 * Jonathan's uploaded art (1024×1024 PNG, ~2.0 MB) optimized to WebP
 * (~190 KB) and embedded as base64 inside an SVG, same pattern as
 * BrandHeroBanner: the GitHub connector used to land this change cannot
 * push binary files. Replace with a plain .webp asset (and update this
 * src) when committing via git directly.
 *
 * The layer is decorative: aria-hidden, pointer-events-none, no-print,
 * no animation. It fades into the theme background at the bottom so the
 * preset/config cards below stay readable; those cards also get a slight
 * translucency + blur in App.tsx so the art breathes through.
 */

/** Single tuning knob for how present the art feels (0–1). */
export const SUMMON_BACKDROP_OPACITY = 0.32;

const BACKDROP_SRC = "/brand/summon-backdrop.svg";

type SummonBackdropProps = {
  /** Theme page background (hex) the gradient fades into. */
  bg: string;
};

export function SummonBackdrop({ bg }: SummonBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="summon-backdrop no-print pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden"
      style={{ height: "min(150vh, 1800px)" }}
    >
      <img
        src={BACKDROP_SRC}
        alt=""
        width={1024}
        height={1024}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 block h-full w-full object-cover"
        style={{
          opacity: SUMMON_BACKDROP_OPACITY,
          // Center crop: mountain + cabin stay framed on mobile,
          // daffodil foreground anchors the bottom on wide screens.
          objectPosition: "50% 50%",
        }}
      />
      {/* Theme wash: strongest at the edges/bottom so form text and
          card borders keep contrast, lightest mid-frame where the
          peak and sky sit. */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            `linear-gradient(180deg, ${bg}B3 0%, ${bg}59 32%, ${bg}8C 68%, ${bg} 100%)`,
            `radial-gradient(ellipse 90% 70% at 50% 38%, transparent 0%, ${bg}66 100%)`,
          ].join(", "),
        }}
      />
    </div>
  );
}
