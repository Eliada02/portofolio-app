import { describe, expect, it } from "vitest";
import { mailtoDraft, socialHref, socialTarget, whatsappUrl } from "@/lib/contact";
import { profile } from "@/lib/data";

describe("mailtoDraft", () => {
  it("addresses the profile email", () => {
    expect(mailtoDraft()).toMatch(new RegExp(`^mailto:${profile.email}\\?`));
  });

  it("encodes spaces as %20, never +", () => {
    const href = mailtoDraft({ subject: "Hello there", body: "a b" });
    expect(href).toContain("subject=Hello%20there");
    expect(href).not.toContain("+");
  });

  it("drops empty fields entirely", () => {
    expect(mailtoDraft({ subject: "  ", body: "" })).toBe(`mailto:${profile.email}`);
  });
});

describe("social links", () => {
  it("routes email through the prefilled draft, in the same tab", () => {
    expect(socialHref({ label: "Email", url: "mailto:x" })).toBe(mailtoDraft());
    expect(socialTarget("Email")).toBeUndefined();
  });

  it("opens everything else in a new tab", () => {
    expect(socialTarget("GitHub")).toBe("_blank");
  });

  it("builds a wa.me link from digits only", () => {
    expect(whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  });
});
