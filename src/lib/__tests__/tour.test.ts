import { describe, expect, it } from "vitest";
import { buildTour, presentationRect, GUIDE_COLUMN } from "@/lib/tour";
import { APP_MAP } from "@/lib/apps";
import { CHROME, MIN_SIZE } from "@/lib/store";
import { profile, projects } from "@/lib/data";

describe.each(["en", "sq"] as const)("buildTour(%s)", (lang) => {
  const steps = buildTour(lang);

  it("opens with an intro that shows no app", () => {
    expect(steps[0].id).toBe("intro");
    expect(steps[0].app).toBeUndefined();
  });

  it("ends on contact", () => {
    expect(steps.at(-1)!.id).toBe("contact");
    expect(steps.at(-1)!.cta).toBe(profile.resume ? "cv" : undefined);
  });

  it("has unique step ids", () => {
    const ids = steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only points at apps that exist", () => {
    for (const s of steps) if (s.app) expect(APP_MAP).toHaveProperty(s.app);
  });

  it("gives every project a step", () => {
    for (const p of projects)
      expect(steps.some((s) => s.id === `project-${p.id}`)).toBe(true);
  });

  it("never leaves a step without text", () => {
    for (const s of steps) {
      expect(s.text.trim()).not.toBe("");
      expect(s.text).not.toMatch(/undefined|NaN/);
    }
  });

  it("switches the window's side exactly when the app changes", () => {
    const withApp = steps.filter((s) => s.app);
    for (let i = 1; i < withApp.length; i++) {
      const [a, b] = [withApp[i - 1], withApp[i]];
      if (a.app === b.app) expect(b.side).toBe(a.side);
      else expect(b.side).not.toBe(a.side);
    }
  });
});

describe("presentationRect", () => {
  const vw = 1440;
  const vh = 900;

  it.each(["left", "right"] as const)(
    "keeps the window on screen and clear of the guide (%s)",
    (side) => {
      const r = presentationRect("projects", side, vw, vh);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(CHROME.top);
      expect(r.x + r.width).toBeLessThanOrEqual(vw);
      expect(r.y + r.height).toBeLessThanOrEqual(vh - CHROME.bottom);
      // The guide's column stays free on the opposite side.
      if (side === "left") expect(r.x + r.width).toBeLessThanOrEqual(vw - GUIDE_COLUMN);
      else expect(r.x).toBeGreaterThanOrEqual(GUIDE_COLUMN);
    }
  );

  it("never shrinks below the minimum window size", () => {
    const r = presentationRect("projects", "left", 400, 300);
    expect(r.width).toBeGreaterThanOrEqual(MIN_SIZE.width);
    expect(r.height).toBeGreaterThanOrEqual(MIN_SIZE.height);
  });
});
