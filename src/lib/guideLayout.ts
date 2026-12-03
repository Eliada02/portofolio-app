import type { CSSProperties } from "react";

/**
 * Free-space layout for the guide.
 *
 * Instead of fixed positions, the guide measures what's on screen — the menu
 * bar, the Dock, desktop icons, the phone's widget, app grid and dock, any
 * open window — and searches for a spot where the character and its speech
 * bubble together touch none of it. Among the spots that fit, it prefers the
 * one closest to the window being presented.
 *
 * Chrome that should never be covered marks itself with `data-guide-obstacle`.
 * The value "home" marks phone home-screen chrome, which stops mattering once
 * an app sheet covers it.
 */

export type Rect = { x: number; y: number; w: number; h: number };
export type Spot = { x: number; y: number; facing: 1 | -1 };

export type GuidePlacement = {
  spot: Spot;
  bubble: { style: CSSProperties; tail: CSSProperties; origin: string };
};

export const OBSTACLE_ATTR = "data-guide-obstacle";

/** Space kept between the guide and anything it avoids. */
const PAD = 8;
/** Gap between the character and its bubble. */
const GAP = 10;
const EDGE = 8;

/** Reads the on-screen rects of everything marked as an obstacle. */
export function measureObstacles(opts: { includeHome: boolean }): Rect[] {
  if (typeof document === "undefined") return [];
  const nodes = document.querySelectorAll<HTMLElement>(
    `[${OBSTACLE_ATTR}], [data-icon-id]`
  );
  const rects: Rect[] = [];
  nodes.forEach((el) => {
    if (!opts.includeHome && el.getAttribute(OBSTACLE_ATTR) === "home") return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    rects.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  });
  return rects;
}

const overlapArea = (a: Rect, b: Rect) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

const inflate = (r: Rect, p: number): Rect => ({
  x: r.x - p,
  y: r.y - p,
  w: r.w + p * 2,
  h: r.h + p * 2,
});

/** Shortest distance between two rects; 0 when they touch or overlap. */
const gap = (a: Rect, b: Rect) => {
  const dx = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.hypot(dx, dy);
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), Math.max(min, max));

type Variant = "above" | "right" | "left";

export interface PlaceGuideOptions {
  vw: number;
  vh: number;
  char: { w: number; h: number };
  /** Bubble heights to try, tallest first; the bubble scrolls if it's cut. */
  bubbleHeights: number[];
  /** Bubble widths to try, widest first. */
  bubbleWidths: number[];
  obstacles: Rect[];
  /** The window being presented: stand beside it, never on it. */
  target?: Rect;
  /** With no target, the point the guide gravitates to. */
  prefer: { x: number; y: number };
}

/**
 * Finds where the character stands and where its bubble goes. Feet are tried
 * on every surface the character could stand on (obstacle tops, the target
 * window's bottom edge, the screen floor) plus a coarse vertical scan, which
 * is what finds open space in the middle of a phone's home screen.
 */
export function placeGuide(o: PlaceGuideOptions): GuidePlacement {
  const { vw, vh, char } = o;
  const blocks = [...o.obstacles, ...(o.target ? [o.target] : [])].map((r) =>
    inflate(r, PAD)
  );

  const floors = new Set<number>();
  floors.add(Math.round(vh - EDGE));
  for (const r of blocks) floors.add(Math.round(r.y));
  if (o.target) floors.add(Math.round(o.target.y + o.target.h));
  for (let y = vh - EDGE; y > char.h; y -= 24) floors.add(Math.round(y));

  const supported = (cx: number, feet: number) => {
    if (feet >= vh - EDGE - 1) return true;
    if (o.target && Math.abs(feet - (o.target.y + o.target.h)) < 2) return true;
    return blocks.some(
      (r) =>
        Math.abs(feet - r.y) < 2 && cx > r.x && cx < r.x + r.w
    );
  };

  type Candidate = {
    score: number;
    overlap: number;
    cx: number;
    feet: number;
    variant: Variant;
    bw: number;
    bh: number;
  };

  const search = (bh: number) => {
    let best: Candidate | null = null;
    let leastBad: Candidate | null = null;

    for (const feet of floors) {
      const charTop = feet - char.h;
      if (charTop < EDGE) continue;
      for (let cx = char.w / 2 + EDGE; cx <= vw - char.w / 2 - EDGE; cx += 8) {
        const charRect = { x: cx - char.w / 2, y: charTop, w: char.w, h: char.h };

        for (const bw of o.bubbleWidths) {
          for (const variant of ["above", "right", "left"] as const) {
            let b: Rect;
            if (variant === "above") {
              b = {
                x: clamp(cx - bw / 2, EDGE, vw - bw - EDGE),
                y: charTop - GAP - bh,
                w: bw,
                h: bh,
              };
            } else {
              b = {
                x: variant === "right" ? cx + char.w / 2 + GAP : cx - char.w / 2 - GAP - bw,
                y: feet - bh,
                w: bw,
                h: bh,
              };
            }
            if (b.x < EDGE || b.x + b.w > vw - EDGE || b.y < EDGE) continue;

            let overlap = 0;
            for (const r of blocks) overlap += overlapArea(charRect, r) + overlapArea(b, r);

            const center = { x: cx, y: feet - char.h / 2 };
            let score: number;
            if (o.target) {
              const t = o.target;
              score =
                gap(charRect, t) * 3 +
                Math.abs(feet - Math.min(t.y + t.h, vh - EDGE)) * 0.6 +
                gap(b, t) * 0.5;
            } else {
              score = Math.hypot(center.x - o.prefer.x, center.y - o.prefer.y);
            }
            score += (o.bubbleWidths[0] - bw) * 0.8;
            if (!supported(cx, feet)) score += 80;

            const c: Candidate = { score, overlap, cx, feet, variant, bw, bh };
            if (overlap === 0) {
              if (!best || score < best.score) best = c;
            } else if (
              !leastBad ||
              overlap * 4 + score < leastBad.overlap * 4 + leastBad.score
            ) {
              leastBad = c;
            }
          }
        }
      }
    }
    return { best, leastBad };
  };

  let chosen: Candidate | null = null;
  let fallback: Candidate | null = null;
  for (const bh of o.bubbleHeights) {
    const { best, leastBad } = search(bh);
    if (best) {
      chosen = best;
      break;
    }
    fallback ??= leastBad;
  }
  const c = chosen ?? fallback ?? {
    cx: vw - char.w / 2 - EDGE,
    feet: vh - EDGE,
    variant: "above" as Variant,
    bw: Math.min(o.bubbleWidths[0], vw - EDGE * 2),
    bh: o.bubbleHeights[o.bubbleHeights.length - 1],
    score: 0,
    overlap: 0,
  };

  return toPlacement(c, o);
}

function toPlacement(
  c: { cx: number; feet: number; variant: Variant; bw: number; bh: number },
  o: PlaceGuideOptions
): GuidePlacement {
  const { vw, vh, char } = o;
  const charTop = c.feet - char.h;

  // Face the window being presented; with none, face the bubble.
  const towards = o.target
    ? o.target.x + o.target.w / 2
    : c.variant === "left"
      ? 0
      : c.variant === "right"
        ? vw
        : o.prefer.x;
  const facing: 1 | -1 = towards >= c.cx ? 1 : -1;

  // Bubbles are anchored by their bottom edge, so a bubble shorter than the
  // estimate still sits against the character rather than floating off.
  if (c.variant === "above") {
    const left = clamp(c.cx - c.bw / 2, EDGE, vw - c.bw - EDGE);
    const tailLeft = clamp(c.cx - left - 6, 14, c.bw - 26);
    return {
      spot: { x: c.cx, y: c.feet, facing },
      bubble: {
        style: { left, bottom: vh - (charTop - GAP), width: c.bw, maxHeight: c.bh },
        tail: { left: tailLeft, bottom: -6 },
        origin: `${tailLeft + 6}px 100%`,
      },
    };
  }

  const left =
    c.variant === "right" ? c.cx + char.w / 2 + GAP : c.cx - char.w / 2 - GAP - c.bw;
  // The tail points at the character's face.
  const tailBottom = clamp(char.h - 34, 14, c.bh - 26);
  return {
    spot: { x: c.cx, y: c.feet, facing },
    bubble: {
      style: { left, bottom: vh - c.feet, width: c.bw, maxHeight: c.bh },
      tail: c.variant === "right" ? { left: -6, bottom: tailBottom } : { right: -6, bottom: tailBottom },
      origin: `${c.variant === "right" ? "0%" : "100%"} calc(100% - ${tailBottom + 6}px)`,
    },
  };
}

/** A box (the launcher) dropped in the free spot nearest `prefer`. */
export function placeBox(o: {
  vw: number;
  vh: number;
  size: { w: number; h: number };
  obstacles: Rect[];
  prefer: { x: number; y: number };
}): { left: number; top: number } {
  const blocks = o.obstacles.map((r) => inflate(r, PAD));
  let best: { left: number; top: number; d: number } | null = null;
  for (let top = EDGE; top <= o.vh - o.size.h - EDGE; top += 8) {
    for (let left = EDGE; left <= o.vw - o.size.w - EDGE; left += 8) {
      const r = { x: left, y: top, w: o.size.w, h: o.size.h };
      if (blocks.some((b) => overlapArea(r, b) > 0)) continue;
      const d = Math.hypot(left + o.size.w / 2 - o.prefer.x, top + o.size.h / 2 - o.prefer.y);
      if (!best || d < best.d) best = { left, top, d };
    }
  }
  return best ?? { left: o.vw - o.size.w - EDGE, top: o.vh - o.size.h - EDGE };
}

/**
 * Rough rendered height of the bubble for a text, so the search can reserve
 * room before the bubble exists. Errs tall; the real bubble is bottom-anchored
 * and only ever as tall as its content.
 */
export function estimateBubbleHeight(text: string, width: number, extras = 0) {
  const charsPerLine = Math.max(16, (width - 28) / 6.9);
  const lines = Math.ceil(text.length / charsPerLine) + 1;
  // Padding, header, progress bar and footer around ~22px lines of text.
  return Math.round(lines * 22 + 128 + extras);
}

/**
 * Height of the strip an app sheet leaves free on a phone while the guide is
 * presenting: room for the character and a few lines of its bubble, without
 * shrinking the app below about two thirds of the screen.
 */
export function mobileGuideReserve() {
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  return clamp(Math.round(vh * 0.34), 210, 300);
}
