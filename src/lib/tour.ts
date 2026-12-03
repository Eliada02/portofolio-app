"use client";

import { create } from "zustand";
import {
  CHROME,
  DEFAULT_SIZE,
  MIN_SIZE,
  useOS,
  type AppId,
} from "@/lib/store";
import {
  education,
  experience,
  firstName,
  interests,
  profile,
  projects,
  skills,
} from "@/lib/data";

/**
 * The guided tour: a presenter that walks a visitor through the portfolio,
 * opening each app as it talks about it.
 *
 * The script is built from `data.ts` rather than written out in full, so the
 * names, employers, dates and projects it mentions can't drift from what the
 * apps show. Only the connecting sentences are hand-written, in both
 * languages; the Albanian summaries of roles and projects live in the maps
 * below, because the source data is in English.
 */

export type TourLang = "sq" | "en";

export type TourStep = {
  id: string;
  /** The app to bring to the front while this step is on screen. */
  app?: AppId;
  /**
   * Which half of the screen the app's window takes; the guide stands in the
   * other. Alternates each time the app changes, so the guide jumps across.
   */
  side?: "left" | "right";
  title: string;
  text: string;
  /** Extra action rendered under the text. */
  cta?: "cv";
};

// --- Albanian grammar for the one name the script declines ---------------

/** Genitive: "i Eliadës". Names in -a decline like feminine nouns. */
const genitive = (name: string) =>
  name.endsWith("a") ? `${name.slice(0, -1)}ës` : `${name}it`;

const isCurrent = (period: string) => /present/i.test(period);

/** "a, b and c" / "a, b dhe c". */
function list(items: string[], lang: TourLang) {
  if (items.length <= 1) return items.join("");
  const and = lang === "en" ? "and" : "dhe";
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

// --- Short summaries, keyed by the source data ---------------------------
// The data's own bullet points are written for reading, not for a guide to
// say aloud; these are one sentence each. Anything missing falls back to the
// data, so a new job or project still gets a step.

/** Keyed by `experience[].company`. */
const ROLE_SUMMARY: Record<string, { en: string; sq: string }> = {
  BIZ360: {
    en: "Built full stack features for client projects with NestJS, PostgreSQL and Next.js, including REST APIs and Docker.",
    sq: "Ndërtoi funksionalitete full stack për projekte klientësh me NestJS, PostgreSQL dhe Next.js, përfshirë REST API dhe Docker.",
  },
  MCN: {
    en: "Grew from intern to junior developer, shipping production features in React, Next.js and TypeScript.",
    sq: "U rrit nga praktikant në zhvillues junior, duke ndërtuar funksionalitete në prodhim me React, Next.js dhe TypeScript.",
  },
  "Albania Lab Sh.p.k": {
    en: "Built a MERN expense tracker during a 150-hour internship.",
    sq: "Ndërtoi një Expense Tracker me MERN gjatë një praktike 150-orëshe.",
  },
};

/** Keyed by `projects[].id`. */
const PROJECT_SUMMARY: Record<string, { en: string; sq: string }> = {
  "deutsch-trainer": {
    en: "A German-learning web app for Albanian speakers: AI corrects mistakes and explains them in Albanian, with user accounts, progress tracking and neural pronunciation. Built with FastAPI and installable as a PWA.",
    sq: "Një aplikacion web për shqipfolësit që mësojnë gjermanisht: AI korrigjon gabimet dhe i shpjegon në shqip, me llogari përdoruesish, ndjekje të progresit dhe shqiptim me zë neural. I ndërtuar me FastAPI dhe i instalueshëm si PWA.",
  },
  "desktop-portfolio": {
    en: "This portfolio: an interactive macOS-style desktop built with Next.js, TypeScript and Tailwind CSS.",
    sq: "Ky portofol: një desktop interaktiv në stilin e macOS, i ndërtuar me Next.js, TypeScript dhe Tailwind CSS.",
  },
  "ai-backend-service": {
    en: "Bachelor's thesis: a Go service that turns plain-language instructions into MySQL operations through the OpenAI API.",
    sq: "Teza e bachelor-it: një shërbim në Go që i kthen udhëzimet në gjuhë natyrale në operacione MySQL, përmes OpenAI API.",
  },
  "ekonomisti-bot": {
    en: "A prototype Telegram bot that keeps the books for a concrete-block business: AI reads the day's work, and Google Sheets calculates wages, costs, waste and profit.",
    sq: "Një prototip boti në Telegram që mban financat e një biznesi blloqesh betoni: AI kupton punën e ditës, dhe Google Sheets llogarit pagat, kostot, firon dhe fitimin.",
  },
  "agent-lab": {
    en: "Three AI agents in progress, built only on free services: research with cited sources, CSV analysis with charts, and a team that writes reports using both.",
    sq: "Tre agjentë AI në zhvillim, vetëm me shërbime falas: kërkim me burime, analizë CSV me grafikë dhe një ekip që shkruan raporte duke përdorur të dy.",
  },
  "jobscout-ai": {
    en: "In progress: an agent that finds job listings, scores the company and the fit, and sends the best matches to Telegram.",
    sq: "Në zhvillim: një agjent që gjen njoftime pune, vlerëson kompaninë dhe përshtatjen, dhe dërgon më të mirat në Telegram.",
  },
};

/** The skill groups the guide names, and what it calls them. */
const SKILL_LABEL: Record<string, { en: string; sq: string }> = {
  Frontend: { en: "Frontend", sq: "Frontend" },
  Backend: { en: "Backend", sq: "Backend" },
  Databases: { en: "Databases", sq: "Bazat e të dhënave" },
  AI: { en: "AI", sq: "AI" },
};

/** "Mar. 2026 — Sep. 2026" → "2026"; "Dec. 2024 — Mar. 2026" → "2024–2026". */
function years(period: string, lang: TourLang) {
  const found = period.match(/\d{4}/g) ?? [];
  const start = found[0];
  if (!start) return period;
  if (isCurrent(period)) return lang === "en" ? `${start}–present` : `${start}–sot`;
  const end = found[found.length - 1];
  return end === start ? start : `${start}–${end}`;
}

// --- The script ----------------------------------------------------------

export function buildTour(lang: TourLang): TourStep[] {
  const en = lang === "en";
  const name = firstName;
  const steps: TourStep[] = [];

  steps.push({
    id: "intro",
    title: en ? "Welcome" : "Mirë se erdhe",
    text: en
      ? `Hi, I'm ${name}'s guide. I'll walk you through this portfolio in a few short steps. Press Next to begin.`
      : `Përshëndetje, jam guida e ${genitive(name)}. Do të të prezantoj këtë portofol në disa hapa të shkurtër. Kliko "Para" për të filluar.`,
  });

  steps.push({
    id: "about",
    app: "about",
    title: profile.name,
    text: en
      ? `${profile.name} is a ${profile.role} based in ${profile.location}, building web applications across frontend, backend and AI.${profile.openToWork ? " Currently open to new opportunities." : ""}`
      : `${profile.name} është ${profile.role} me bazë në Tiranë, që ndërton aplikacione web në frontend, backend dhe AI.${profile.openToWork ? " Aktualisht është i hapur për mundësi të reja." : ""}`,
  });

  const degrees = education.map((e) => {
    // The GPA stays in the window; spoken, "3.57 / 4.00" is just noise.
    const degree = e.degree.split(/\s*—\s*/)[0];
    const when = isCurrent(e.period)
      ? en ? "in progress" : "në vazhdim"
      : years(e.period, lang);
    return `${degree}, ${e.school} (${when})`;
  });
  steps.push({
    id: "education",
    app: "experience",
    title: en ? "Education" : "Edukimi",
    text: `${list(degrees, lang)}.`,
  });

  experience.forEach((job, i) => {
    const summary = ROLE_SUMMARY[job.company]?.[lang] ?? job.points[0];
    steps.push({
      id: `job-${i}`,
      app: "experience",
      title: `${job.company} · ${years(job.period, lang)}`,
      text: en
        ? `${job.role} at ${job.company}. ${summary}`
        : `${job.role} në ${job.company}. ${summary}`,
    });
  });

  const stack = skills
    .filter((g) => SKILL_LABEL[g.category])
    .map((g) => `${SKILL_LABEL[g.category][lang]}: ${list(g.items.slice(0, 3), lang)}.`);
  steps.push({
    id: "skills",
    app: "skills",
    title: en ? "Skills" : "Aftësitë",
    text: `${en ? "Core stack." : "Teknologjitë kryesore."} ${stack.join(" ")}`,
  });

  if (interests.length > 0) {
    steps.push({
      id: "interests",
      app: "about",
      title: en ? "Interests" : "Interesat",
      text: en
        ? `Beyond client work: ${list(interests.map((x) => x.en), "en")}.`
        : `Përtej punës me klientët: ${list(interests.map((x) => x.sq), "sq")}.`,
    });
  }

  projects.forEach((p) => {
    steps.push({
      id: `project-${p.id}`,
      app: "projects",
      title: `${p.name} · ${p.year}`,
      text:
        PROJECT_SUMMARY[p.id]?.[lang] ??
        `${p.summary} ${en ? "Built with" : "Teknologjitë:"} ${list(p.tags.slice(0, 3), lang)}.`,
    });
  });

  steps.push({
    id: "contact",
    app: "contact",
    title: en ? "Contact" : "Kontakti",
    text: en
      ? `To get in touch, use email, LinkedIn or GitHub from this window${profile.resume ? ", or download the CV below" : ""}. Thank you for your time.`
      : `Për kontakt, përdor email-in, LinkedIn ose GitHub nga kjo dritare${profile.resume ? ", ose shkarko CV-në më poshtë" : ""}. Faleminderit për kohën!`,
    cta: profile.resume ? "cv" : undefined,
  });

  // Alternate the window's side whenever the app changes.
  let side: "left" | "right" = "left";
  let prevApp: AppId | undefined;
  for (const s of steps) {
    if (!s.app) continue;
    if (prevApp && s.app !== prevApp) side = side === "left" ? "right" : "left";
    s.side = side;
    prevApp = s.app;
  }

  return steps;
}

/** Width kept free beside a presented window for the guide and its bubble. */
export const GUIDE_COLUMN = 380;

/**
 * Where a step's window goes: centred in the part of the screen the guide
 * leaves free, narrowed if it has to be, so the bubble never covers it.
 */
export function presentationRect(
  app: AppId,
  side: "left" | "right",
  vw: number,
  vh: number
) {
  const g = CHROME.gutter * 2;
  const region = vw - GUIDE_COLUMN;
  const width = Math.max(MIN_SIZE.width, Math.min(DEFAULT_SIZE[app].width, region - g * 2));
  const availH = vh - CHROME.top - CHROME.bottom - g;
  const height = Math.max(MIN_SIZE.height, Math.min(DEFAULT_SIZE[app].height, availH));
  const inset = Math.max(g, (region - width) / 2);
  return {
    x: Math.round(side === "left" ? inset : vw - width - inset),
    y: Math.round(CHROME.top + Math.max(g / 2, (availH - height) / 2)),
    width,
    height,
  };
}


/** Albanian if the visitor's browser asks for it, English otherwise. */
export function detectLang(): TourLang {
  if (typeof navigator === "undefined") return "en";
  return navigator.languages?.some((l) => l.toLowerCase().startsWith("sq"))
    ? "sq"
    : "en";
}

// --- State ---------------------------------------------------------------

type TourStore = {
  active: boolean;
  lang: TourLang;
  index: number;
  /** The visitor's preference; it only plays where a voice exists. */
  voice: boolean;
  start: (lang?: TourLang) => void;
  go: (index: number) => void;
  stop: () => void;
  setLang: (lang: TourLang) => void;
  setVoice: (on: boolean) => void;
};

/**
 * Moves the screen from one step to the next: the previous step's window goes
 * to the Dock when the app changes, and the new one opens in its half of the
 * screen. This runs in the same update that changes the step, not in an
 * effect afterwards — the guide jumps to that window, so it has to exist by
 * the time the guide renders for the new step.
 */
function present(lang: TourLang, from: number, to: number) {
  const steps = buildTour(lang);
  const prev = steps[from];
  const next = steps[to];
  if (!next?.app) return;
  const os = useOS.getState();
  if (prev?.app && prev.app !== next.app) os.minimizeApp(prev.app);
  os.openApp(next.app);
  if (typeof window !== "undefined" && next.side) {
    os.resizeWindow(
      next.app,
      presentationRect(next.app, next.side, window.innerWidth, window.innerHeight)
    );
  }
}

export const useTour = create<TourStore>((set, get) => ({
  active: false,
  lang: "en",
  index: 0,
  // Off until the visitor turns it on: a page that talks unprompted is
  // unwelcome in an office, and autoplaying audio is easy to resent.
  voice: false,
  start: (lang) => {
    const l = lang ?? detectLang();
    // A clear stage: whatever was open goes to the Dock, and nothing opens
    // until the visitor asks for the next step.
    useOS.getState().minimizeAll();
    set({ active: true, index: 0, lang: l });
  },
  go: (index) => {
    present(get().lang, get().index, index);
    set({ index });
  },
  stop: () => set({ active: false }),
  setLang: (lang) => set({ lang }),
  setVoice: (voice) => set({ voice }),
}));
