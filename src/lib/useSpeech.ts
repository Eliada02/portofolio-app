"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { TourLang } from "@/lib/tour";

/**
 * Text-to-speech over the browser's free Web Speech API.
 *
 * Which voices exist depends entirely on the browser and OS. English is
 * everywhere; Albanian mostly isn't — Microsoft Edge ships natural Albanian
 * voices, Chrome and Safari usually don't. So callers ask `hasVoice(lang)`
 * and fall back to text rather than reading Albanian with an English voice.
 */

const supported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

// getVoices() returns a fresh array on every call, so useSyncExternalStore
// needs a cached snapshot that only changes when the browser says it did.
let cachedVoices: SpeechSynthesisVoice[] = [];
const NO_VOICES: SpeechSynthesisVoice[] = [];

function subscribe(onChange: () => void) {
  if (!supported()) return () => {};
  const synth = window.speechSynthesis;
  const update = () => {
    cachedVoices = synth.getVoices();
    onChange();
  };
  synth.addEventListener("voiceschanged", update);
  update(); // Firefox has them synchronously and never fires the event.
  return () => synth.removeEventListener("voiceschanged", update);
}

/** Prefer the natural / online voices — the robotic ones undersell a portfolio. */
function pickVoice(voices: SpeechSynthesisVoice[], lang: TourLang) {
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  if (matching.length === 0) return null;
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(v.name) ? 4 : 0) +
    (/google/i.test(v.name) ? 2 : 0) +
    (lang === "en" && /en[-_]US/i.test(v.lang) ? 1 : 0);
  return [...matching].sort((a, b) => score(b) - score(a))[0];
}

export function useSpeech() {
  const voices = useSyncExternalStore(subscribe, () => cachedVoices, () => NO_VOICES);
  const [speaking, setSpeaking] = useState(false);
  // Bumped on every new utterance and on cancel. Callbacks from a superseded
  // utterance — cancel() fires their onend/onerror — check it and bail.
  const token = useRef(0);

  const hasVoice = useCallback(
    (lang: TourLang) => pickVoice(voices, lang) !== null,
    [voices]
  );

  const speak = useCallback(
    (text: string, lang: TourLang, onDone?: () => void) => {
      const voice = pickVoice(voices, lang);
      if (!supported() || !voice) return;
      const synth = window.speechSynthesis;
      const mine = ++token.current;
      synth.cancel();

      // Chrome silently stops long utterances after ~15s, so queue the text
      // a sentence at a time.
      const parts = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = 1.02;
        if (i === 0)
          u.onstart = () => {
            if (token.current === mine) setSpeaking(true);
          };
        if (i === parts.length - 1)
          u.onend = () => {
            if (token.current !== mine) return;
            setSpeaking(false);
            onDone?.();
          };
        u.onerror = () => {
          if (token.current === mine) setSpeaking(false);
        };
        synth.speak(u);
      });
    },
    [voices]
  );

  const cancel = useCallback(() => {
    token.current++;
    if (supported()) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  // Don't keep talking after the guide is gone.
  useEffect(
    () => () => {
      token.current++;
      if (supported()) window.speechSynthesis.cancel();
    },
    []
  );

  return { hasVoice, speak, cancel, speaking };
}
