import { describe, expect, it } from "vitest";
import { estimateBubbleHeight, placeBox, type Rect } from "@/lib/guideLayout";

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("placeBox", () => {
  const base = { vw: 1200, vh: 800, size: { w: 200, h: 120 } };

  it("lands on the preferred point when nothing is in the way", () => {
    const { left, top } = placeBox({ ...base, obstacles: [], prefer: { x: 600, y: 400 } });
    expect(Math.abs(left + 100 - 600)).toBeLessThanOrEqual(8);
    expect(Math.abs(top + 60 - 400)).toBeLessThanOrEqual(8);
  });

  it("steps around an obstacle covering the preferred point", () => {
    const block: Rect = { x: 400, y: 250, w: 400, h: 300 };
    const { left, top } = placeBox({ ...base, obstacles: [block], prefer: { x: 600, y: 400 } });
    expect(overlaps({ x: left, y: top, w: 200, h: 120 }, block)).toBe(false);
  });

  it("stays on screen", () => {
    const { left, top } = placeBox({ ...base, obstacles: [], prefer: { x: -500, y: 5000 } });
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top + 120).toBeLessThanOrEqual(800);
  });
});

describe("estimateBubbleHeight", () => {
  it("grows with the text", () => {
    expect(estimateBubbleHeight("a".repeat(400), 300)).toBeGreaterThan(
      estimateBubbleHeight("short", 300)
    );
  });

  it("shrinks as the bubble widens", () => {
    const text = "a".repeat(400);
    expect(estimateBubbleHeight(text, 340)).toBeLessThanOrEqual(estimateBubbleHeight(text, 260));
  });

  it("reserves room for extras", () => {
    expect(estimateBubbleHeight("hi", 300, 44)).toBe(estimateBubbleHeight("hi", 300) + 44);
  });
});
