// ============================================================================
//  PORTFOLIO DATA — edit everything about you here.
//  This is the single source of truth for the whole macOS desktop.
// ============================================================================

export const profile = {
  name: "Eliada Salla",
  role: "Junior Full-Stack Developer",
  /** Current employer. Leave empty while between roles. */
  company: "",
  /** Shows the green "Open to work" status in place of the employer. */
  openToWork: true,
  location: "Tirana, Albania",
  email: "eliada.salla@outlook.com",
  phone: "+355 69 340 6752",
  /**
   * A real photo for the avatar, as a path under public/ — e.g.
   * "/avatar.jpg". Leave undefined and the drawn SVG portrait is used
   * instead. Supply at least 512x512, square and centred on the face:
   * it renders up to 128px, which is 256px on a retina display.
   */
  photo: "/avatar-1.svg" as string | undefined,
  /**
   * CSS object-position for the photo. The source is 360x202, so a square
   * frame fills vertically and crops horizontally — only the x value does
   * anything, and 51% is where the face sits.
   */
  photoPosition: "51% 50%",
  tagline: "Junior full-stack developer building web products end to end — React and Next.js on the front, NestJS and PostgreSQL behind them.",
  /** The one-line value proposition, used as the hero headline. */
  headline:
    "Junior Full-Stack Developer building web applications end to end — from React interfaces to NestJS APIs and PostgreSQL.",
  /**
   * Path to a CV under public/, e.g. "/eliada-salla-cv.pdf". While this is
   * undefined the Download CV action is hidden rather than shipped broken.
   */
  resume: "/eliada-salla-cv.pdf" as string | undefined,
  bio: [
    "Hi — I'm Eliada, a junior full-stack developer with about two years of commercial experience across frontend, backend and full stack work, with React, Next.js, TypeScript, Node.js, NestJS and PostgreSQL. I hold a B.Sc. in Computer Science from the University of New York Tirana and I'm currently pursuing an M.Sc. in Computer Science & Artificial Intelligence, building AI agents on the side.",
    "I work across REST APIs, third-party integrations and Docker, and I like tracing a problem from the browser all the way down to the SQL query. I'm looking for a junior full-stack role in Tirana or remote, ideally with room to grow into AI features. This portfolio is built as a small macOS desktop — open the apps in the dock to explore my work.",
  ],
  socials: [
    { label: "GitHub", url: "https://github.com/Eliada02", handle: "@Eliada02" },
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/eliada-salla/",
      handle: "in/eliada-salla",
    },
    {
      label: "Email",
      url: "mailto:eliada.salla@outlook.com",
      handle: "eliada.salla@outlook.com",
    },
  ],
};

/** What follows the role in a one-line intro: availability, or the employer. */
export const currentStatus = profile.openToWork
  ? "Open to work"
  : profile.company;

/** How the copy addresses Eliada — in greetings, placeholders and the boot log. */
export const firstName = profile.name.split(" ")[0];

export type Project = {
  id: string;
  name: string;
  year: string;
  summary: string;
  description: string;
  tags: string[];
  link?: string;
  repo?: string;
  accent: string; // tailwind gradient classes
  /** Spans the full width of the bento grid — reserve it for one project. */
  featured?: boolean;
  /**
   * Path under public/, e.g. "/shots/expense-tracker.png". Without one the
   * card frame paints the accent gradient instead of an empty placeholder.
   */
  screenshot?: string;
  /** Describes the screenshot for screen readers. Required alongside one. */
  screenshotAlt?: string;
  /** One line on what the project actually solves, and how. */
  problem?: string;
  solution?: string;
};

export const projects: Project[] = [
  {
    id: "desktop-portfolio",
    name: "Desktop Portfolio",
    year: "2026",
    summary: "This portfolio, built as a miniature macOS desktop.",
    description:
      "A personal portfolio that behaves like an operating system: a dock, draggable and resizable windows, a menu bar and a working terminal. Built with Next.js App Router, TypeScript, Tailwind CSS and shadcn/ui, with window state handled by a small global store.",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui"],
    repo: "https://github.com/Eliada02/portofolio-app",
    accent: "from-brand-cerise to-brand-magenta",
    featured: true,
    problem:
      "A CV is skimmed in fifteen seconds and says nothing about how someone builds.",
    solution:
      "An operating system you can actually use, so exploring it is the demonstration.",
  },
  {
    id: "ai-backend-service",
    name: "AI as a Backend Service",
    year: "2024",
    summary: "B.Sc. thesis: plain-language instructions turned into MySQL CRUD.",
    description:
      "A Go web service on AWS EC2 that turns plain-language instructions into MySQL CRUD operations via the OpenAI API and a code-generation model. Tested with Postman, with responses in about 4–7 seconds. The case study is on GitHub.",
    tags: ["Go", "Node.js", "MySQL", "AWS", "OpenAI API"],
    repo: "https://github.com/Eliada02/ai-as-backend-service",
    accent: "from-brand-magenta to-brand-ink",
    problem:
      "Simple database operations still need someone who can write the query.",
    solution:
      "A backend that accepts an instruction in plain language and runs the matching CRUD operation.",
  },
  {
    id: "agent-lab",
    name: "Agent Lab",
    year: "2026",
    summary: "Three AI agents, in progress.",
    description:
      "A research RAG assistant, a data-analyst agent and a multi-agent report team, built on free-tier AI services. Work in progress.",
    tags: ["AI agents", "RAG", "Python"],
    accent: "from-brand-ink to-brand-cerise",
    problem: "Learning how agents behave takes building them, not reading about them.",
    solution: "Three small agents, each exploring a different pattern: retrieval, analysis and collaboration.",
  },
  {
    id: "expense-tracker",
    name: "Expense Tracker",
    year: "2023",
    summary: "Full stack MERN app for tracking personal spending.",
    description:
      "A full stack expense tracker built during a 150-hour internship at Albania Lab, on the MERN stack: a React front end integrated with an Express and Node.js API backed by MongoDB.",
    tags: ["React", "Node.js", "Express.js", "MongoDB"],
    repo: "https://github.com/Eliada02/Expense-Tracker-Application",
    accent: "from-brand-sand to-brand-cerise",
    problem: "Tracking personal spending across categories without living in a spreadsheet.",
    solution: "A MERN app with transaction CRUD and category summaries.",
  },
];

export type Experience = {
  role: string;
  company: string;
  period: string;
  location: string;
  points: string[];
};

export const experience: Experience[] = [
  {
    role: "Full Stack Developer",
    company: "BIZ360",
    period: "Mar. 2026 — Sep. 2026",
    location: "Tirana, AL",
    points: [
      "Built and maintained full stack features for client projects: Node.js / NestJS services, a PostgreSQL data layer and React / Next.js interfaces.",
      "Designed and documented REST APIs with Swagger / OpenAPI and integrated external and third-party services.",
      "Traced data and performance issues on live projects from the browser to the SQL query; wrote queries, schemas and migrations.",
      "Containerised applications with Docker; worked in a pull-request workflow with code review.",
    ],
  },
  {
    role: "Frontend Developer / Junior Software Developer",
    company: "MCN",
    period: "Dec. 2024 — Mar. 2026",
    location: "Tirana, AL",
    points: [
      "Progressed from internship to junior developer; built and maintained production features in React, Next.js and TypeScript / JavaScript.",
      "Implemented responsive interfaces and reusable components; integrated the frontend with backend APIs.",
      "Worked in an Agile team with designers and backend developers: code reviews, sprint planning and stand-ups.",
    ],
  },
  {
    role: "Web Developer Intern",
    company: "Albania Lab Sh.p.k",
    period: "Mar. 2023 — Jun. 2023",
    location: "Tirana, AL",
    points: [
      "Built a full stack Expense Tracker on the MERN stack (MongoDB, Express.js, React, Node.js) during a 150-hour internship.",
    ],
  },
];

// Courses & training — rendered as its own section under Experience.
export const courses: Experience[] = [
  {
    role: "Web Development Program",
    company: "SDA Protik",
    period: "2022 — 2023",
    location: "Tirana, AL",
    points: [
      "HTML, CSS, JavaScript, React, Node.js and Express.js.",
    ],
  },
];

export type SkillGroup = { category: string; items: string[] };

export const skills: SkillGroup[] = [
  {
    category: "Frontend",
    items: [
      "React",
      "Next.js",
      "TypeScript",
      "JavaScript (ES6+)",
      "Redux Toolkit",
      "Tailwind CSS",
      "shadcn/ui",
      "HTML5",
      "CSS3",
    ],
  },
  {
    category: "Backend",
    items: [
      "Node.js",
      "NestJS",
      "Express.js",
      "Python",
      "REST APIs",
      "Swagger / OpenAPI",
      "Third-party integrations",
    ],
  },
  {
    category: "Databases",
    items: ["PostgreSQL", "MySQL", "SQL", "MongoDB", "Supabase"],
  },
  {
    // Backed by the B.Sc. thesis (OpenAI API) and Agent Lab (RAG, agents).
    category: "AI",
    items: ["OpenAI API", "RAG", "AI agents", "Python"],
  },
  {
    category: "Tools & Practices",
    items: [
      "Git",
      "GitHub",
      "Docker",
      "Postman",
      "Agile / Scrum",
      "Code review",
      "Linux / Bash (basics)",
    ],
  },
];

/**
 * The first `count` entries of a skill group. Both the boot log and the About
 * header advertise a short stack line; reading it from here keeps either of
 * them from claiming something the Skills app doesn't list.
 */
export const topSkills = (category: string, count: number) =>
  skills.find((g) => g.category === category)?.items.slice(0, count) ?? [];

export const education = [
  {
    school: "Faculty of Defence and Security, Armed Forces Academy",
    degree: "M.Sc. Computer Science & Artificial Intelligence",
    period: "Nov. 2026 — Present",
  },
  {
    school: "University of New York Tirana",
    degree: "B.Sc. Computer Science — GPA 3.57 / 4.00",
    period: "Oct. 2021 — Jul. 2024",
  },
];

/**
 * Interests around the work — side projects, communities, what you read or
 * build for fun. The guided tour gives these their own step once the list
 * has anything in it; while it's empty the step is skipped.
 * Example: { en: "building AI agents", sq: "ndërtimi i agjentëve AI" }
 */
export const interests: { en: string; sq: string }[] = [];

export const languages = [
  "Albanian (native)",
  "English (fluent)",
  "Italian (beginner)",
  "German (beginner)",
];
