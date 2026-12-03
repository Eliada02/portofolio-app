"use client";

import { useId } from "react";
import { motion, type Transition } from "motion/react";
import { PORTRAIT } from "@/components/Avatar";

export type Pose = "jump" | "wave" | "point";

/** The character's drawing space. Feet rest on the bottom edge. */
export const CHARACTER_VIEWBOX = { w: 100, h: 166 };

const C = PORTRAIT.colors;
const JEANS = "#2E3550";
const JEANS_SHADE = "#232842";
const SHOE = "#F6EFE9";

/**
 * Limb angles per pose, in degrees, for a character facing right. 0 hangs
 * straight down; positive swings the limb toward the viewer's left. An array
 * loops, which is how idle gestures stay alive without extra state.
 */
const LIMBS: Record<
  Pose,
  { back: number | number[]; front: number | number[]; legs: number }
> = {
  jump: { back: 150, front: -150, legs: 18 },
  wave: { back: 10, front: [-140, -168, -140], legs: 0 },
  point: { back: [12, 18, 12], front: [-98, -106, -98], legs: 0 },
};

export interface GuideCharacterProps {
  pose: Pose;
  /** 1 faces right, -1 faces left: toward whatever it's presenting. */
  facing: 1 | -1;
  speaking: boolean;
  reduceMotion: boolean;
}

/**
 * The guide, drawn full-body. The head is the avatar portrait redrawn at
 * 0.8 scale, sharing its palette and hair geometry, so the character and the
 * round avatar elsewhere on the page are recognisably the same person.
 * Limbs rotate about the shoulder and hip; facing is a mirror of the whole.
 */
export function GuideCharacter({
  pose,
  facing,
  speaking,
  reduceMotion,
}: GuideCharacterProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `guide-${uid}-${name}`;
  const limbs = LIMBS[pose];

  const swing = (angle: number | number[], delay = 0): Transition =>
    Array.isArray(angle) && !reduceMotion
      ? { duration: pose === "wave" ? 0.9 : 2.4, repeat: Infinity, ease: "easeInOut", delay }
      : { type: "spring", stiffness: 260, damping: 18 };
  // With reduced motion, a looping gesture holds its first angle.
  const still = (angle: number | number[]) =>
    reduceMotion && Array.isArray(angle) ? angle[0] : angle;

  return (
    <svg
      viewBox={`0 0 ${CHARACTER_VIEWBOX.w} ${CHARACTER_VIEWBOX.h}`}
      className="size-full overflow-visible drop-shadow-[0_6px_10px_rgb(0_0_0/0.25)]"
      style={{
        transform: facing < 0 ? "scaleX(-1)" : undefined,
        transition: "transform 180ms ease-out",
      }}
      aria-hidden
    >
      <defs>
        <linearGradient id={id("top")} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#F8A828" />
          <stop offset="1" stopColor={C.topShade} />
        </linearGradient>
        <linearGradient id={id("skin")} x1="0.15" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#F79447" />
          <stop offset="0.55" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinShade} />
        </linearGradient>
        <radialGradient id={id("hair")} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#59180F" />
          <stop offset="0.55" stopColor="#3A0E0C" />
          <stop offset="1" stopColor="#250707" />
        </radialGradient>
      </defs>

      {/* Legs, behind the hoodie hem. */}
      {[
        { x: 43, dir: 1, fill: JEANS_SHADE },
        { x: 57, dir: -1, fill: JEANS },
      ].map((leg) => (
        <g key={leg.x} transform={`translate(${leg.x} 124)`}>
          <motion.g
            style={{ transformBox: "fill-box", originX: 0.5, originY: 0 }}
            animate={{ rotate: limbs.legs * leg.dir }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <path d="M0 0v30" stroke={leg.fill} strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="3" cy="36" rx="7.5" ry="4" fill={SHOE} />
            <path d="M-4.5 38.6h15" stroke="#D9CEC6" strokeWidth="1.6" strokeLinecap="round" />
          </motion.g>
        </g>
      ))}

      {/* Back arm, behind the body. */}
      <Arm
        x={35}
        angle={still(limbs.back)}
        transition={swing(limbs.back, 0.3)}
        sleeve={C.topShade}
        skin={C.skinShade}
      />

      {/* Hoodie */}
      <path
        d="M30 94c0-8 5-12.5 12-13h16c7 .5 12 5 12 13l-1.6 33c-12 2.6-24.8 2.6-36.8 0z"
        fill={`url(#${id("top")})`}
      />
      <path d="M41.5 81.5c3 5.5 14 5.5 17 0" fill="none" stroke={C.topShade} strokeWidth="3" strokeLinecap="round" />
      {/* Pocket and a </> mark: it's a developer's hoodie. */}
      <path d="M38 113h24l2 9H36z" fill={C.topShade} opacity="0.55" />
      <text
        x="50"
        y="103"
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill="#FFFFFF"
        fillOpacity="0.85"
      >
        {"</>"}
      </text>

      <Head id={id} speaking={speaking} reduceMotion={reduceMotion} />

      {/* Front arm: the one that waves and points. */}
      <Arm
        x={65}
        angle={still(limbs.front)}
        transition={swing(limbs.front)}
        // Solid, not the hoodie gradient: a gradient's bounding box is
        // degenerate on a straight vertical stroke, which paints nothing.
        sleeve="#F2A225"
        skin={C.skin}
      />
    </svg>
  );
}

function Arm({
  x,
  angle,
  transition,
  sleeve,
  skin,
}: {
  x: number;
  angle: number | number[];
  transition: Transition;
  sleeve: string;
  skin: string;
}) {
  // Drawn hanging from (0,0) and symmetric about x=0, so the fill-box origin
  // at (50%, 0) is exactly the shoulder.
  return (
    <g transform={`translate(${x} 88)`}>
      <motion.g
        style={{ transformBox: "fill-box", originX: 0.5, originY: 0 }}
        animate={{ rotate: angle }}
        transition={transition}
      >
        <path d="M0 0v22" stroke={sleeve} strokeWidth="10" strokeLinecap="round" />
        <path d="M0 23v8" stroke={skin} strokeWidth="7" strokeLinecap="round" />
        <circle cx="0" cy="33" r="4.6" fill={skin} />
      </motion.g>
    </g>
  );
}

/** The avatar portrait's head, in its own 120-unit space, scaled to fit. */
function Head({
  id,
  speaking,
  reduceMotion,
}: {
  id: (name: string) => string;
  speaking: boolean;
  reduceMotion: boolean;
}) {
  const hair = `url(#${id("hair")})`;
  const skin = `url(#${id("skin")})`;

  return (
    <g transform="translate(2 14) scale(0.8)">
      <g fill={hair}>
        {PORTRAIT.hairBack.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill={C.hairMid} opacity="0.32">
        {PORTRAIT.hairCoils.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill={C.hairGlow} opacity="0.3">
        {PORTRAIT.hairRim.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>

      <path d="M52.5 72h15v14h-15z" fill={C.skinShade} />

      <ellipse cx="41.5" cy="58" rx="4.6" ry="6.2" fill={C.skinShade} />
      <ellipse cx="78.5" cy="58" rx="4.6" ry="6.2" fill={skin} />
      <path
        d="M41.5 51c0-13.4 8.2-22 18.5-22s18.5 8.6 18.5 22v7.5c0 14.6-8.2 24-18.5 24s-18.5-9.4-18.5-24z"
        fill={skin}
      />
      <path
        d="M70.5 32.5c5 4 8 10.8 8 18.5v7.5c0 14.6-8.2 24-18.5 24-1.7 0-3.4-.3-5-.8 10.6-2.2 17.9-12 17.9-25z"
        fill={C.skinShade}
        opacity="0.4"
      />

      <g fill={hair}>
        {PORTRAIT.hairFringe.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>

      <g stroke={C.browDark} strokeWidth="2.9" strokeLinecap="round" fill="none">
        <path d="M44 45c2.8-2.8 8.4-3.2 11.6-1.3" />
        <path d="M64.4 43.7c3.2-1.9 8.8-1.5 11.6 1.3" />
      </g>

      {/* Eyes, blinking every few seconds. */}
      <motion.g
        style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
        animate={reduceMotion ? undefined : { scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4.2, times: [0, 0.93, 0.965, 1], repeat: Infinity }}
      >
        <ellipse cx="50" cy="54.5" rx="6" ry="5" fill="#FFFFFF" />
        <ellipse cx="70" cy="54.5" rx="6" ry="5" fill="#FFFFFF" />
        <circle cx="50.8" cy="55" r="3.8" fill={C.iris} />
        <circle cx="70.8" cy="55" r="3.8" fill={C.iris} />
        <circle cx="50.8" cy="55" r="1.8" fill={C.pupil} />
        <circle cx="70.8" cy="55" r="1.8" fill={C.pupil} />
        <circle cx="49.4" cy="53.4" r="1.3" fill="#FFFFFF" />
        <circle cx="69.4" cy="53.4" r="1.3" fill="#FFFFFF" />
      </motion.g>

      <g fill="#BFD8D4" fillOpacity="0.16" stroke={C.frame} strokeWidth="2.2" strokeLinecap="round">
        <rect x="38.5" y="45.5" width="23" height="19" rx="8.5" />
        <rect x="62.5" y="45.5" width="23" height="19" rx="8.5" />
      </g>
      <g fill="none" stroke={C.frame} strokeWidth="2.2" strokeLinecap="round">
        <path d="M59.6 51c1.8-1.3 3.6-1.3 5.4 0" />
        <path d="M38.5 51 33 53" />
        <path d="M85.5 51 91 53" />
      </g>
      <g stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="2.4" strokeLinecap="round">
        <path d="M45 49.5 41 58" />
        <path d="M69 49.5 65 58" />
      </g>

      <path
        d="M59.6 61.5c-.7 3.2-2.2 5-4.3 5.6"
        fill="none"
        stroke={C.skinShade}
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {speaking ? (
        // Talking: the mouth opens and closes. Not lip-sync — the browser's
        // speech API doesn't expose visemes — but it reads as speech.
        <motion.ellipse
          cx="60"
          cy="73.5"
          rx="6.5"
          fill={C.mouth}
          initial={{ ry: 2 }}
          animate={reduceMotion ? { ry: 3 } : { ry: [1.6, 4.8, 2.4, 5.4, 1.8, 3.8, 1.6] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : (
        <>
          <path
            d="M50 70.5c3.4-1.8 16.6-1.8 20 0-1.8 6.8-6.6 10-10 10s-8.2-3.2-10-10z"
            fill={C.mouth}
          />
          <path
            d="M52.4 71.2c3.2-1.1 13.2-1.1 16 0-1.1 2.9-4.6 4.1-8 4.1s-6.9-1.2-8-4.1z"
            fill="#FFFFFF"
          />
        </>
      )}
    </g>
  );
}
