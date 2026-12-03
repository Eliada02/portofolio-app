"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { profile } from "@/lib/data";
import { frontmostWindow, useOS } from "@/lib/store";
import {
  estimateBubbleHeight,
  measureObstacles,
  mobileGuideReserve,
  placeBox,
  placeGuide,
  type Rect,
  type Spot,
} from "@/lib/guideLayout";
import { buildTour, useTour, type TourLang } from "@/lib/tour";
import { useSpeech } from "@/lib/useSpeech";
import {
  CHARACTER_VIEWBOX,
  GuideCharacter,
  type Pose,
} from "./GuideCharacter";

/** Rendered character size, per shell. */
const SIZE = {
  desktop: { w: 92, h: Math.round((92 * CHARACTER_VIEWBOX.h) / CHARACTER_VIEWBOX.w) },
  mobile: { w: 64, h: Math.round((64 * CHARACTER_VIEWBOX.h) / CHARACTER_VIEWBOX.w) },
};
type Size = (typeof SIZE)["desktop"];


const UI = {
  en: {
    step: (i: number, n: number) => `Step ${i} of ${n}`,
    prev: "Previous step",
    next: "Next",
    finish: "Finish",
    voiceOn: "Mute voice",
    voiceOff: "Read aloud",
    noVoice: "This browser has no English voice",
    close: "End the tour",
    cv: "Download CV",
    skip: "Show the full text",
    region: "Portfolio guide",
  },
  sq: {
    step: (i: number, n: number) => `Hapi ${i} nga ${n}`,
    prev: "Hapi i mëparshëm",
    next: "Para",
    finish: "Mbaro",
    voiceOn: "Hiq zërin",
    voiceOff: "Lexoje me zë",
    noVoice: "Ky shfletues nuk ka zë shqip. Provo Microsoft Edge për ta dëgjuar.",
    close: "Mbyll turin",
    cv: "Shkarko CV-në",
    skip: "Shfaq tekstin e plotë",
    region: "Guida e portofolit",
  },
} satisfies Record<TourLang, unknown>;

export interface GuideProps {
  variant: "desktop" | "mobile";
  /** Whether the "Më prezanto" launcher may show while no tour is running. */
  showLauncher?: boolean;
}

/**
 * The presenter. A launcher that starts the tour on click (never on its own:
 * a voice that talks before it's asked to is the fastest way to lose a
 * visitor), and, while the tour runs, a full-body character that jumps to
 * each step's window, lands, and talks about it from a speech bubble.
 */
export function Guide({ variant, showLauncher = true }: GuideProps) {
  const active = useTour((s) => s.active);

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          key="stage"
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.25 }}
        >
          <GuideStage variant={variant} />
        </motion.div>
      ) : (
        showLauncher && <Launcher key="launcher" variant={variant} />
      )}
    </AnimatePresence>
  );
}

/** The launcher pill's footprint, for finding it a free spot. */
const LAUNCHER = { w: 190, h: 48 };

function Launcher({ variant }: { variant: GuideProps["variant"] }) {
  const start = useTour((s) => s.start);
  const windows = useOS((s) => s.windows);
  const { vw, vh } = useViewport();
  const mobile = variant === "mobile";
  const obstacles = useObstacles(true, `${vw}x${vh}`, windows);
  if (!obstacles) return null;

  // Bottom-right, clear of the Dock, desktop icons and the phone's dock.
  const pos = placeBox({
    vw,
    vh,
    size: LAUNCHER,
    obstacles,
    prefer: { x: vw - LAUNCHER.w / 2 - 16, y: mobile ? vh * 0.62 : vh - 130 },
  });

  return (
    <motion.button
      type="button"
      onClick={() => start()}
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.4 }}
      aria-label="Më prezanto: guided tour of the portfolio"
      style={{ left: pos.left, top: pos.top, height: LAUNCHER.h }}
      className="material-thick rim fixed z-9500 flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-left elevate-panel transition hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative">
        <Avatar className="size-9 rounded-full ring-2 ring-primary/60" />
        <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
          <Sparkles className="size-2.5" />
        </span>
      </span>
      <span className="leading-tight">
        <span className="block text-[13px] font-semibold text-foreground">
          Më prezanto
        </span>
        <span className="block text-[11px] text-muted-foreground">
          Guided tour · SQ / EN
        </span>
      </span>
    </motion.button>
  );
}

// --- Viewport ------------------------------------------------------------

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
// A string, so the snapshot compares by value between renders.
const readViewport = () => `${window.innerWidth}x${window.innerHeight}`;

function useViewport() {
  const s = useSyncExternalStore(subscribeResize, readViewport, () => "1280x800");
  const [vw, vh] = s.split("x").map(Number);
  return { vw, vh };
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), Math.max(min, max));

// --- Measuring the screen ----------------------------------------------

/**
 * The on-screen chrome to keep clear of, re-measured a frame after anything
 * that could move it. A frame later, not during render, because on the first
 * render after unlocking the desktop's own chrome hasn't been committed yet.
 */
function useObstacles(includeHome: boolean, key: string, windows: unknown) {
  const [rects, setRects] = useState<Rect[] | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setRects(measureObstacles({ includeHome }))
    );
    return () => cancelAnimationFrame(id);
  }, [includeHome, key, windows]);
  return rects;
}

// --- Stage ---------------------------------------------------------------

function GuideStage({ variant }: { variant: GuideProps["variant"] }) {
  const { lang, index, voice, go, stop, setLang, setVoice } = useTour();
  const windows = useOS((s) => s.windows);
  const speech = useSpeech();
  const reduceMotion = !!useReducedMotion();
  const { vw, vh } = useViewport();

  const steps = useMemo(() => buildTour(lang), [lang]);
  const step = steps[Math.min(index, steps.length - 1)];
  const isLast = index >= steps.length - 1;
  const t = UI[lang];
  const mobile = variant === "mobile";
  const size = SIZE[variant];

  // The window this step is about. A step without an app (the outro) stays
  // with the last window the tour opened, so the layout doesn't jump.
  const anchorApp =
    step.app ?? steps.slice(0, index).reverse().find((s) => s.app)?.app;
  const win = anchorApp
    ? windows.find((w) => w.id === anchorApp && !w.minimized)
    : undefined;

  // On a phone an open app is a sheet over everything but the strip it
  // leaves for the guide; the home screen's own chrome is hidden behind it.
  const sheetOpen = mobile && !!frontmostWindow(windows);
  const obstacles = useObstacles(!sheetOpen, `${index}:${vw}x${vh}`, windows);

  const target: Rect | undefined =
    win && !mobile ? { x: win.x, y: win.y, w: win.width, h: win.height } : undefined;
  const tx = target?.x, ty = target?.y, tw = target?.w, th = target?.h;

  const placement = useMemo(() => {
    if (!obstacles) return null;
    const all: Rect[] = [...obstacles];
    if (mobile && sheetOpen) {
      // The sheet's final rect, computed rather than measured: it's still
      // springing into place when this runs.
      all.push({ x: 0, y: 0, w: vw, h: vh - 40 - mobileGuideReserve() });
    }
    if (!mobile) {
      // Every other open window is in the way too.
      for (const w of windows)
        if (!w.minimized && w.id !== anchorApp)
          all.push({ x: w.x, y: w.y, w: w.width, h: w.height });
    }
    const widths = mobile
      ? [Math.min(340, vw - 24), vw - size.w - 34]
      : [340, 300, 260];
    const est = estimateBubbleHeight(
      step.text,
      widths[widths.length - 1],
      step.cta ? 44 : 0
    );
    return placeGuide({
      vw,
      vh,
      char: size,
      bubbleWidths: widths,
      bubbleHeights: [est, Math.round(est * 0.75), 220, 170],
      obstacles: all,
      target:
        tx !== undefined && ty !== undefined && tw !== undefined && th !== undefined
          ? { x: tx, y: ty, w: tw, h: th }
          : undefined,
      prefer: sheetOpen ? { x: 0, y: vh } : { x: vw / 2, y: vh * 0.6 },
    });
  }, [obstacles, mobile, sheetOpen, windows, anchorApp, vw, vh, size, step.text, step.cta, tx, ty, tw, th]);

  // The bubble and the voice wait until the character has landed on the step.
  const [landedOn, setLandedOn] = useState(-1);
  const landed = landedOn === index;

  const pose: Pose = !landed ? "jump" : step.app ? "point" : "wave";

  const voiceAvailable = speech.hasVoice(lang);
  const talking = voice && voiceAvailable;

  const next = () => (isLast ? stop() : go(index + 1));
  const prev = () => index > 0 && go(index - 1);

  // Read the step aloud once landed. It never moves on by itself: the next
  // window opens only when the visitor asks for it.
  const { speak, cancel } = speech;
  useEffect(() => {
    if (!talking || !landed) return;
    speak(step.text, lang);
    return cancel;
  }, [talking, landed, step.text, lang, speak, cancel]);

  // Nothing renders until the screen has been measured once: the entrance
  // has to happen where the guide will actually stand.
  if (!placement) return null;
  const { spot, bubble } = placement;

  return (
    <>
      <Jumper
        spot={spot}
        size={size}
        jumpKey={index}
        onLand={setLandedOn}
        reduceMotion={reduceMotion}
      >
        <GuideCharacter
          pose={pose}
          facing={spot.facing}
          speaking={speech.speaking}
          reduceMotion={reduceMotion}
        />
      </Jumper>

      <AnimatePresence>
        {landed && (
          <motion.section
            key={index}
            aria-label={t.region}
            initial={{ opacity: 0, scale: 0.6, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            // Grows out of the tail, so the words come from the character.
            style={{ ...bubble.style, transformOrigin: bubble.origin }}
            className="material-thick rim fixed z-9500 flex flex-col rounded-2xl p-3 elevate-panel"
          >
            <span
              aria-hidden
              className="material-thick absolute size-3 rotate-45"
              style={bubble.tail}
            />

            <header className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground">
                  {step.title}
                </p>
                <p className="text-[11px] text-muted-foreground" aria-live="polite">
                  {t.step(index + 1, steps.length)}
                </p>
              </div>
              <LangSwitch lang={lang} onChange={setLang} />
              <IconButton label={t.close} onClick={stop}>
                <X className="size-3.5" />
              </IconButton>
            </header>

            <div className="scroll-overlay mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
              <Typewriter
                // Remounting per step resets the reveal without an effect.
                key={`${lang}-${step.id}`}
                text={step.text}
                instant={reduceMotion}
                skipLabel={t.skip}
              />
              {step.cta === "cv" && profile.resume && (
                <a
                  href={profile.resume}
                  download
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground transition hover:opacity-90 active:scale-95"
                >
                  <Download className="size-3.5" />
                  {t.cv}
                </a>
              )}
            </div>

            <Progress value={(index + 1) / steps.length} />

            <footer className="mt-2 flex items-center gap-1.5">
              <IconButton
                label={!voiceAvailable ? t.noVoice : voice ? t.voiceOn : t.voiceOff}
                onClick={() => setVoice(!voice)}
                disabled={!voiceAvailable}
                pressed={talking}
              >
                {talking ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              </IconButton>
              {!voiceAvailable && (
                <span
                  className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground"
                  title={t.noVoice}
                >
                  {t.noVoice}
                </span>
              )}

              <div className="ml-auto flex items-center gap-1.5">
                <IconButton label={t.prev} onClick={prev} disabled={index === 0}>
                  <ChevronLeft className="size-4" />
                </IconButton>
                <button
                  type="button"
                  onClick={next}
                  className="inline-flex items-center gap-1 rounded-full bg-primary py-1.5 pl-3.5 pr-2.5 text-[13px] font-medium text-primary-foreground transition hover:opacity-90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isLast ? t.finish : t.next}
                  {!isLast && <ChevronRight className="size-3.5" />}
                </button>
              </div>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Moves the character to `spot`. Its first appearance is an entrance: a
 * portal opens on the floor where the launcher was and the character rises
 * out of it. After that, a new `jumpKey` (a new step) is always a
 * jump: an arc with squash on take-off and landing, then `onLand`. Small
 * moves within a step — the window being dragged — just follow on a spring;
 * large ones (the window closed, the screen resized) jump without re-landing.
 */
function Jumper({
  spot,
  size,
  jumpKey,
  onLand,
  reduceMotion,
  children,
}: {
  spot: Spot;
  size: Size;
  jumpKey: number;
  onLand: (key: number) => void;
  reduceMotion: boolean;
  children: React.ReactNode;
}) {
  const tx = Math.round(spot.x - size.w / 2);
  const ty = Math.round(spot.y - size.h);

  const x = useMotionValue(tx);
  const y = useMotionValue(ty);
  const squash = useMotionValue(1);
  const stretch = useTransform(squash, (v) => 1 + (1 - v) * 0.7);
  // Entrance: `rise` lifts the body out of the floor (0 = fully below it)
  // while the clip hides whatever is still underground; `portal` is the glow.
  const rise = useMotionValue(0);
  const sink = useTransform(rise, (r) => (1 - r) * size.h);
  const clip = useMotionValue("inset(-100% -100% 0 -100%)");
  const portal = useMotionValue(0);
  const entered = useRef(false);
  const [burst, setBurst] = useState(false);

  const landedKey = useRef<number | null>(null);
  const onLandRef = useRef(onLand);
  useEffect(() => {
    onLandRef.current = onLand;
  });

  useEffect(() => {
    const needsLand = landedKey.current !== jumpKey;
    const land = () => {
      if (!needsLand) return;
      landedKey.current = jumpKey;
      onLandRef.current(jumpKey);
    };

    if (reduceMotion) {
      x.set(tx);
      y.set(ty);
      rise.set(1);
      clip.set("none");
      entered.current = true;
      land();
      return;
    }

    if (!entered.current) {
      x.set(tx);
      y.set(ty);
      let cancelled = false;
      const run = async () => {
        // A beat for the desktop to settle before anything moves on it.
        await animate(portal, 1, { duration: 0.45, ease: "backOut", delay: 0.5 });
        if (cancelled) return;
        setBurst(true);
        await animate(rise, [0, 1.22, 1], {
          duration: 0.75,
          times: [0, 0.65, 1],
          ease: ["easeOut", "easeInOut"],
        });
        if (cancelled) return;
        entered.current = true;
        clip.set("none");
        land();
        animate(portal, 0, { duration: 0.3 });
      };
      run();
      return () => {
        cancelled = true;
      };
    }

    const dist = Math.hypot(tx - x.get(), ty - y.get());
    if (!needsLand && dist < 120) {
      const spring = { type: "spring", stiffness: 420, damping: 36 } as const;
      const a = animate(x, tx, spring);
      const b = animate(y, ty, spring);
      return () => {
        a.stop();
        b.stop();
      };
    }

    const duration = clamp(dist / 900, 0.55, 0.95);
    const peak = Math.min(y.get(), ty) - (dist < 40 ? 70 : 100);
    const total = duration + 0.25;
    const ground = duration / total;
    const controls = [
      animate(x, tx, { duration, ease: "easeInOut" }),
      animate(y, [y.get(), peak, ty], {
        duration,
        times: [0, 0.42, 1],
        ease: ["easeOut", "easeIn"],
      }),
      animate(squash, [1, 0.8, 1.12, 1.06, 0.8, 1], {
        duration: total,
        times: [0, 0.08, 0.22, ground - 0.02, ground + (1 - ground) * 0.4, 1],
      }),
    ];

    let cancelled = false;
    Promise.all(controls).then(() => {
      if (!cancelled) land();
    });
    return () => {
      cancelled = true;
      controls.forEach((c) => c.stop());
    };
  }, [tx, ty, jumpKey, reduceMotion, x, y, squash, rise, clip, portal]);

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-9500"
      style={{ x, y, width: size.w, height: size.h }}
    >
      {burst && <SparkBurst />}
      {/* The portal: a glowing hole in the floor, under the feet. */}
      <motion.div
        className="absolute -bottom-2.5 left-1/2 h-5 w-[140%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(20_6_14/0.9)_40%,var(--primary)_75%,transparent)] shadow-[0_0_24px_6px_color-mix(in_oklab,var(--primary)_55%,transparent)]"
        style={{ scaleX: portal, opacity: portal }}
      />
      <motion.div className="size-full" style={{ clipPath: clip }}>
        <motion.div
          className="size-full"
          style={{ y: sink, scaleY: squash, scaleX: stretch, originY: 1 }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Sparks thrown up out of the portal as the character rises through it. */
const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const angle = Math.PI * (0.1 + (0.8 * i) / 11); // a fan over the portal
  const dist = 46 + ((i * 37) % 30);
  return { x: Math.cos(angle) * dist * 1.3, y: -Math.sin(angle) * dist - 24, size: 3 + (i % 3) };
});

function SparkBurst() {
  return (
    <div className="absolute bottom-0 left-1/2">
      {SPARKS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-primary shadow-[0_0_8px_2px_var(--primary)]"
          style={{ width: s.size, height: s.size }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: s.x, y: s.y, opacity: [0, 1, 0], scale: [0.4, 1, 0.2] }}
          transition={{ duration: 1, delay: i * 0.025, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/** Reveals the text as if it's being typed. Click to show it all at once. */
function Typewriter({
  text,
  instant,
  skipLabel,
}: {
  text: string;
  instant: boolean;
  skipLabel: string;
}) {
  const [shown, setShown] = useState(() => (instant ? text.length : 0));
  const done = shown >= text.length;

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setShown((n) => Math.min(text.length, n + 2)), 18);
    return () => clearInterval(id);
  }, [done, text.length]);

  return (
    <p
      className="text-[13.5px] leading-relaxed text-foreground"
      onClick={() => setShown(text.length)}
      title={done ? undefined : skipLabel}
    >
      {/* Screen readers get the whole sentence once, not a letter stream. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, shown)}
        {!done && (
          <span className="ml-px inline-block h-3.5 w-0.5 animate-pulse bg-primary align-middle" />
        )}
      </span>
    </p>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div className="mt-3 h-1 shrink-0 overflow-hidden rounded-full bg-foreground/10">
      <motion.div
        className="h-full rounded-full bg-primary"
        initial={false}
        animate={{ width: `${value * 100}%` }}
        transition={{ type: "spring", stiffness: 200, damping: 30 }}
      />
    </div>
  );
}

function LangSwitch({
  lang,
  onChange,
}: {
  lang: TourLang;
  onChange: (lang: TourLang) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Language / Gjuha"
      className="flex rounded-full bg-foreground/8 p-0.5 text-[11px] font-semibold"
    >
      {(["sq", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={lang === l}
          onClick={() => onChange(l)}
          className={`rounded-full px-2 py-0.5 uppercase transition ${
            lang === l
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`grid size-7 shrink-0 place-items-center rounded-full transition hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 ${
        pressed ? "text-primary" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
