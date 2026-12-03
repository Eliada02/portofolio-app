"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileText, LayoutGrid } from "lucide-react";
import { useOS, type AppId } from "@/lib/store";
import { useTour } from "@/lib/tour";
import { APP_MAP } from "@/lib/apps";
import { profile } from "@/lib/data";
import { HelloMark, HELLO_DURATION } from "./HelloMark";
import { AmbientBackdrop } from "./boot/AmbientBackdrop";
import { AvatarOrbit } from "./boot/AvatarOrbit";
import { BootLog } from "./boot/BootLog";
import { LockMenuBar } from "./boot/LockMenuBar";
import { TouchIdButton, type UnlockPhase } from "./boot/TouchIdButton";

/** Beat between the last stroke landing and the screen lifting away. */
const HOLD = 0.5;
/** Time the unlocked state is held before the desktop takes over. */
const HANDOFF_MS = 380;
/** Set once someone has unlocked; later visits skip straight to the desktop. */
const UNLOCKED_KEY = "portfolio-unlocked";

const QUICK_ACTION =
  "inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white/85 backdrop-blur-md transition hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

/** `#projects`, `#contact`… — an app named in the URL, if it's a real one. */
function appFromHash(): AppId | null {
  const id = window.location.hash.slice(1);
  return Object.hasOwn(APP_MAP, id) ? (id as AppId) : null;
}

export function BootScreen() {
  const setBooted = useOS((s) => s.setBooted);
  const openApp = useOS((s) => s.openApp);
  const reduced = useReducedMotion();
  const [greeted, setGreeted] = useState(false);
  const [phase, setPhase] = useState<UnlockPhase>("idle");

  useEffect(() => {
    const ms = reduced ? 900 : (HELLO_DURATION + HOLD) * 1000;
    const t = setTimeout(() => setGreeted(true), ms);
    return () => clearTimeout(t);
  }, [reduced]);

  // The intro is for a first visit. A returning visitor, or anyone following
  // a link straight to an app (a CV pointing at #projects), lands on the
  // desktop instead of sitting through it again.
  useEffect(() => {
    const target = appFromHash();
    let returning = false;
    try {
      returning = localStorage.getItem(UNLOCKED_KEY) === "1";
    } catch {
      /* storage blocked — treat as a first visit */
    }
    if (!target && !returning) return;
    setBooted(true);
    // A deep link gets exactly the app it names; otherwise the guide comes
    // out to present the portfolio, in place of the START HERE window.
    if (target) openApp(target);
    else useTour.getState().start();
  }, [setBooted, openApp]);

  const scan = () => setPhase("scanning");

  /** Called when the sensor finishes reading. Stable, so the sensor's own
   *  scan timer isn't restarted by a re-render mid-read. */
  const unlock = useCallback(() => {
    setPhase("unlocked");
    try {
      localStorage.setItem(UNLOCKED_KEY, "1");
    } catch {
      /* nothing to do */
    }
    setTimeout(() => {
      setBooted(true);
      // The guide makes the entrance instead of a START HERE window. The
      // unlock click counts as the user gesture browsers want before speech.
      useTour.getState().start();
    }, HANDOFF_MS);
  }, [setBooted]);

  /**
   * The quick path, for a visitor with thirty seconds: straight to the
   * desktop with START HERE open, no scan and no guide. The tour is still one
   * click away inside that window.
   */
  const skipToDesktop = useCallback(() => {
    try {
      localStorage.setItem(UNLOCKED_KEY, "1");
    } catch {
      /* nothing to do */
    }
    setBooted(true);
    openApp("welcome");
  }, [setBooted, openApp]);

  // Enter / Space unlock too — a login screen that only takes a click is not
  // reachable from a keyboard.
  useEffect(() => {
    if (!greeted || phase !== "idle") return;
    const onKey = (e: KeyboardEvent) => {
      // A focused link or button handles its own Enter / Space — the quick
      // actions below must not start a scan instead of doing their job.
      if ((e.target as HTMLElement | null)?.closest?.("a, button")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setPhase("scanning");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [greeted, phase]);

  return (
    <div className="fixed inset-0 z-10000 overflow-hidden">
      {/* The lock screen sits underneath from the start, so lifting the hello
          curtain reveals it already settled — as macOS does after setup. */}
      <div className="absolute inset-0">
        <AmbientBackdrop />
        <LockMenuBar />

        {/* Click anywhere to begin the scan, behind the content so the sensor
            still gets its own hover and clicks. */}
        <button
          type="button"
          onClick={() => phase === "idle" && scan()}
          className="absolute inset-0 z-0 cursor-default"
          aria-label="Unlock"
          tabIndex={-1}
        />

        <div className="relative flex h-full flex-col items-center justify-center gap-4 px-6">
          <AvatarOrbit />

          <div className="relative -mt-4 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {profile.name}
            </h1>
            <p className="mt-1 max-w-md text-balance text-sm text-white/70">
              {profile.headline}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/80 backdrop-blur-md">
              Interactive macOS Portfolio — unlock to explore
            </span>
          </div>

          <div className="relative mt-2">
            <TouchIdButton phase={phase} onScan={scan} onComplete={unlock} />
          </div>

          {/* The quick path. The lock screen is theatre; a recruiter who only
              wants the facts shouldn't have to sit through it. */}
          <div className="relative flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={skipToDesktop}
              className={QUICK_ACTION}
            >
              <LayoutGrid className="size-3.5 shrink-0" />
              Skip to desktop
            </button>
            {profile.resume && (
              <a
                href={profile.resume}
                target="_blank"
                rel="noopener"
                className={QUICK_ACTION}
              >
                <FileText className="size-3.5 shrink-0" />
                View CV (PDF)
              </a>
            )}
          </div>
        </div>

        <BootLog />
      </div>

      <AnimatePresence>
        {!greeted && (
          <motion.div
            key="hello"
            // Lifts straight up like a curtain, uncovering the login below.
            exit={{ y: "-100%" }}
            transition={{
              duration: reduced ? 0.4 : 1.3,
              ease: [0.7, 0, 0.3, 1],
            }}
            // Skipping is a click anywhere — the same escape macOS gives you.
            onClick={() => setGreeted(true)}
            className="absolute inset-0 z-10 flex items-center justify-center bg-[#190a13]"
          >
            {/* The brand pinks at their deepest — dark enough for the white
                stroke to carry, warm enough to belong to the desktop it hands
                off to. Sand only grazes the floor; any more washes out. */}
            <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_18%_12%,#9f2b68_0%,transparent_60%),radial-gradient(85%_65%_at_86%_18%,#6b1f49_0%,transparent_58%),radial-gradient(110%_80%_at_50%_110%,#de3163_0%,transparent_60%)]" />
            <HelloMark />
            {/* The click-anywhere skip is invisible, and unreachable from a
                keyboard — this says it exists and gives it a focus target. */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGreeted(true);
              }}
              className="absolute bottom-6 right-6 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/80 backdrop-blur-md transition hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Skip intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
