import {
  courses,
  education,
  languages,
  profile,
  skills,
} from "@/lib/data";

/** The production origin. Link previews and the sitemap need absolute URLs. */
export const SITE_URL = "https://eliada-salla.netlify.app";

/** The page title every surface uses: tab, link previews, structured data. */
export const SITE_TITLE = `${profile.name} — ${profile.role}`;

const [locality, country] = profile.location.split(/,\s*/);

/**
 * schema.org description of the person behind the portfolio, built from
 * data.ts so search engines read the same facts the apps show. Email and
 * phone are left out on purpose: structured data is scraped as readily as
 * it is indexed.
 */
export function personJsonLd() {
  return {
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    description: profile.tagline,
    url: SITE_URL,
    address: {
      "@type": "PostalAddress",
      addressLocality: locality,
      addressCountry: country,
    },
    sameAs: profile.socials
      .filter((s) => s.url.startsWith("http"))
      .map((s) => s.url),
    alumniOf: [...education, ...courses].map((e) => ({
      "@type": "EducationalOrganization",
      name: "school" in e ? e.school : e.company,
    })),
    knowsAbout: [...new Set(skills.flatMap((g) => g.items))],
    knowsLanguage: languages.map((l) => l.replace(/\s*\(.*\)$/, "")),
  };
}

/** A page's JSON-LD: the person, as the subject of a profile page. */
export function profilePageJsonLd(path: string, name: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: new URL(path, SITE_URL).toString(),
    name,
    mainEntity: personJsonLd(),
  };
}

/**
 * Serialises JSON-LD for a <script> tag. `<` is escaped so no string in the
 * data can close the tag early.
 */
export const jsonLdHtml = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
