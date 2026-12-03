import type { Metadata } from "next";
import Link from "next/link";
import {
  courses,
  education,
  experience,
  languages,
  profile,
  projects,
  skills,
  type Experience,
} from "@/lib/data";
import { jsonLdHtml, profilePageJsonLd } from "@/lib/site";

/**
 * The CV as one plain, server-rendered page.
 *
 * The desktop opens its content in windows after JavaScript runs, so a
 * crawler reading the home page sees little more than a name. This page
 * carries everything as semantic HTML — for search engines, screen readers,
 * printing, and the recruiter who just wants to read. It is built from
 * data.ts like every app, so the two can never disagree.
 */

const title = `CV — ${profile.name}, ${profile.role}`;
const description = `${profile.name} — ${profile.role} in ${profile.location}. ${profile.tagline}`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/cv" },
  openGraph: { title, description, url: "/cv", type: "profile" },
  twitter: { title, description },
};

const linkClass =
  "font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm";

function Section({
  id,
  heading,
  children,
}: {
  id: string;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-10 break-inside-avoid-page">
      <h2
        id={id}
        className="border-b border-border pb-2 text-sm font-semibold uppercase tracking-wide text-primary"
      >
        {heading}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Role({ item }: { item: Experience }) {
  return (
    <article className="break-inside-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-semibold">
          {item.role} <span className="font-normal text-muted-foreground">— {item.company}</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {item.period} · {item.location}
        </p>
      </div>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
        {item.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </article>
  );
}

export default function CvPage() {
  const links = profile.socials.filter((s) => s.url.startsWith("http"));

  return (
    // The root layout locks the body for the desktop; this page scrolls in
    // its own container, and prints at its natural height.
    <div className="h-dvh overflow-y-auto bg-background text-foreground print:h-auto print:overflow-visible">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(profilePageJsonLd("/cv", title)),
        }}
      />

      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {profile.name}
          </h1>
          <p className="mt-1 text-lg font-medium text-primary">{profile.role}</p>
          <p className="mt-3 text-muted-foreground">{profile.headline}</p>

          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <li>{profile.location}</li>
            <li>
              <a href={`mailto:${profile.email}`} className={linkClass}>
                {profile.email}
              </a>
            </li>
            {links.map((s) => (
              <li key={s.label}>
                <a href={s.url} target="_blank" rel="noopener" className={linkClass}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>

          <nav aria-label="Other formats" className="mt-5 flex flex-wrap gap-2 text-sm print:hidden">
            <Link
              href="/"
              className="rounded-lg bg-primary px-3.5 py-2 font-medium text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Open the interactive portfolio
            </Link>
            {profile.resume && (
              <a
                href={profile.resume}
                download
                className="rounded-lg border border-border bg-card px-3.5 py-2 font-medium transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Download PDF
              </a>
            )}
          </nav>
        </header>

        <Section id="summary" heading="Summary">
          <div className="space-y-3 leading-relaxed">
            {profile.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Section>

        <Section id="experience" heading="Experience">
          <div className="space-y-6">
            {experience.map((item) => (
              <Role key={`${item.company}-${item.period}`} item={item} />
            ))}
          </div>
        </Section>

        <Section id="projects" heading="Projects">
          <div className="space-y-6">
            {projects.map((p) => (
              <article key={p.id} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{p.year}</p>
                </div>
                <p className="mt-1 text-sm leading-relaxed">{p.description}</p>
                <p className="mt-1.5 text-xs text-muted-foreground">{p.tags.join(" · ")}</p>
                {(p.link || p.repo) && (
                  <p className="mt-1.5 flex gap-4 text-sm">
                    {p.link && (
                      <a href={p.link} target="_blank" rel="noopener" className={linkClass}>
                        Live site
                      </a>
                    )}
                    {p.repo && (
                      <a href={p.repo} target="_blank" rel="noopener" className={linkClass}>
                        Source code
                      </a>
                    )}
                  </p>
                )}
              </article>
            ))}
          </div>
        </Section>

        <Section id="skills" heading="Skills">
          <dl className="space-y-2 text-sm">
            {skills.map((g) => (
              <div key={g.category} className="sm:flex sm:gap-3">
                <dt className="shrink-0 font-semibold sm:w-36">{g.category}</dt>
                <dd className="text-muted-foreground">{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="education" heading="Education">
          <ul className="space-y-3">
            {education.map((e) => (
              <li key={e.degree} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  <span className="font-semibold">{e.degree}</span>
                  <span className="text-muted-foreground"> — {e.school}</span>
                </span>
                <span className="text-sm text-muted-foreground">{e.period}</span>
              </li>
            ))}
          </ul>
          {courses.length > 0 && (
            <div className="mt-6 space-y-6">
              {courses.map((c) => (
                <Role key={`${c.company}-${c.period}`} item={c} />
              ))}
            </div>
          )}
        </Section>

        <Section id="languages" heading="Languages">
          <p className="text-sm">{languages.join(" · ")}</p>
        </Section>
      </main>
    </div>
  );
}
