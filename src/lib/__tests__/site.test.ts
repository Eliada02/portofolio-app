import { describe, expect, it } from "vitest";
import { jsonLdHtml, personJsonLd, profilePageJsonLd, SITE_URL } from "@/lib/site";
import { profile } from "@/lib/data";

describe("structured data", () => {
  const person = personJsonLd();

  it("describes the person from data.ts", () => {
    expect(person.name).toBe(profile.name);
    expect(person.jobTitle).toBe(profile.role);
  });

  it("links only public profiles, never mailto", () => {
    expect(person.sameAs.length).toBeGreaterThan(0);
    for (const url of person.sameAs) expect(url).toMatch(/^https?:\/\//);
  });

  it("leaves out email and phone", () => {
    const text = JSON.stringify(person);
    expect(text).not.toContain(profile.email);
    expect(text).not.toContain(profile.phone);
  });

  it("lists each skill once", () => {
    expect(new Set(person.knowsAbout).size).toBe(person.knowsAbout.length);
  });

  it("gives each page an absolute URL", () => {
    expect(profilePageJsonLd("/cv", "CV").url).toBe(`${SITE_URL}/cv`);
  });

  it("can't close its <script> tag early", () => {
    const html = jsonLdHtml({ text: "</script><script>alert(1)</script>" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html).text).toContain("</script>");
  });
});
