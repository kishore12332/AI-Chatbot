"use client";

import { langMeta, type Lang } from "@/lib/i18n";

/**
 * Mithra's voice — fast streaming female neural voice via /api/tts, with
 * automatic offline fallback to browser speechSynthesis.
 *
 * Speed optimizations:
 *   - First sentence plays immediately via progressive HTTP audio streaming
 *     (GET /api/tts?...) as soon as the first MP3 bytes arrive (~250–400 ms).
 *   - Remaining sentences are pre-fetched in the background while sentence 1
 *     is speaking, so transitions have 0 ms gap.
 *   - Calling warmUpServerVoice(lang) pre-opens the server's WebSocket so the
 *     very first question after opening the page also starts fast.
 */

export const NEURAL_VOICES: Record<Lang, string> = {
  en: "Neerja Neural (English · India)",
  ta: "Pallavi Neural (Tamil · India)",
  te: "Shruti Neural (Telugu · India)",
  hi: "Swara Neural (Hindi · India)",
  ml: "Sobhana Neural (Malayalam · India)",
  mr: "Aarohi Neural (Marathi · India)",
  bn: "Tanishaa Neural (Bengali · India)",
};

const FEMALE =
  /heera|neerja|veena|kalpana|swara|aditi|raveena|lekha|priya|pallavi|shruti|sobhana|shobhana|aarohi|tanishaa|tanisha|ananya|kavya|vani|zira|aria|jenny|michelle|sonia|libby|natasha|clara|emma|female|woman|samantha|karen|moira|tessa|fiona|serena|victoria|susan|hazel|catherine|allison|ava\b|joanna|kendra|kimberly|salli|ivy|google us english/i;
const MALE =
  /\bmale\b|\bman\b|ravi|prabhat|hemant|madhur|valluvar|mohan|midhun|manohar|bashkar|bhaskar|kumar|arjun|david|mark|guy\b|ryan|george|daniel|rishi|alex\b|fred|james|thomas|aaron|arthur|oliver|william|liam|brian|matthew|justin|joey|eric|christopher|roger|steffan|connor|google uk english male/i;
const CLEAR = /natural|neural|online|premium|enhanced|wavenet/i;

const chosen = new Map<Lang, SpeechSynthesisVoice | null>();

/* Persistent audio player & state so async speech isn't blocked or garbage-collected. */
let player: HTMLAudioElement | null = null;
let currentBlobUrls: string[] = [];
let currentAbort: AbortController | null = null;
let activeUtterances: SpeechSynthesisUtterance[] = [];
let speakToken = 0;
const warmedLangs = new Map<Lang, number>();

/** Tiny silent WAV used to unlock HTMLAudioElement inside a user click/tap gesture. */
const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function getPlayer(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!player) {
    player = new Audio();
    player.preload = "auto";
  }
  return player;
}

/**
 * Call inside a click / submit / tap handler before async work (like fetch("/api/chat"))
 * so Chrome/Safari/Edge allow the upcoming spoken reply to autoplay.
 */
export function unlockAudio() {
  const a = getPlayer();
  if (!a || !a.paused) return;
  try {
    a.src = SILENT_WAV;
    const p = a.play();
    if (p) {
      p.then(() => {
        if (a.src === SILENT_WAV) {
          a.pause();
          a.currentTime = 0;
        }
      }).catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

/** Pre-warm the server's neural TTS WebSocket for the active language (fire-and-forget). */
export function warmUpServerVoice(lang: Lang) {
  if (typeof window === "undefined" || navigator.onLine === false) return;
  const last = warmedLangs.get(lang) ?? 0;
  if (Date.now() - last < 30_000) return;
  warmedLangs.set(lang, Date.now());
  fetch(`/api/tts?warm=1&lang=${encodeURIComponent(lang)}`, { priority: "low" as RequestPriority }).catch(() => {});
}

const langOf = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();

function chooseBrowserVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const cached = chosen.get(lang);
  if (cached && voices.includes(cached)) return cached;

  const code = lang.toLowerCase();
  const mine = voices.filter((v) => langOf(v).split("-")[0] === code && !MALE.test(v.name));
  const score = (v: SpeechSynthesisVoice) =>
    (FEMALE.test(v.name) ? 8 : 0) +
    (CLEAR.test(v.name) ? 6 : 0) +
    (/google/i.test(v.name) ? 3 : 0) +
    (/-in$/.test(langOf(v)) ? 2 : 0) +
    (v.localService ? 0 : 1);
  const best = mine.sort((a, b) => score(b) - score(a))[0] ?? null;
  chosen.set(lang, best);
  return best;
}

export const canSpeak = () => typeof window !== "undefined";

export function hasVoice(lang: Lang): boolean | null {
  if (typeof window === "undefined") return null;
  if (navigator.onLine !== false) return true;
  if (!("speechSynthesis" in window)) return false;
  if (!window.speechSynthesis.getVoices().length) return null;
  return !!chooseBrowserVoice(lang);
}

export type VoiceInfo = {
  ready: boolean;
  neuralVoice: string;
  chosen: { name: string; lang: string; localService: boolean } | null;
  skippedMaleCount: number;
};

export function getVoiceInfo(lang: Lang): VoiceInfo {
  const neuralVoice = NEURAL_VOICES[lang];
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { ready: true, neuralVoice, chosen: null, skippedMaleCount: 0 };
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return { ready: false, neuralVoice, chosen: null, skippedMaleCount: 0 };
  const best = chooseBrowserVoice(lang);
  const code = lang.toLowerCase();
  const skippedMaleCount = voices.filter((v) => langOf(v).split("-")[0] === code && MALE.test(v.name)).length;
  return {
    ready: true,
    neuralVoice,
    chosen: best ? { name: best.name, lang: best.lang, localService: best.localService } : null,
    skippedMaleCount,
  };
}

export function warmUpVoices(onReady?: () => void) {
  if (typeof window === "undefined") return () => {};
  const onChange = () => {
    chosen.clear();
    onReady?.();
  };
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", onChange);
  }
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.removeEventListener?.("voiceschanged", onChange);
    }
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Spoken words for the short forms used on screen. */
const UNITS: Record<Lang, { rupees: string; km: string; m: string; min: string; h: string; about: string }> = {
  en: { rupees: "rupees", km: "kilometres", m: "metres", min: "minutes", h: "hours", about: "about " },
  ta: { rupees: "ரூபாய்", km: "கிலோமீட்டர்", m: "மீட்டர்", min: "நிமிடம்", h: "மணி நேரம்", about: "சுமார் " },
  te: { rupees: "రూపాయలు", km: "కిలోమీటర్లు", m: "మీటర్లు", min: "నిమిషాలు", h: "గంటలు", about: "సుమారు " },
  hi: { rupees: "रुपये", km: "किलोमीटर", m: "मीटर", min: "मिनट", h: "घंटे", about: "लगभग " },
  ml: { rupees: "രൂപ", km: "കിലോമീറ്റർ", m: "മീറ്റർ", min: "മിനിറ്റ്", h: "മണിക്കൂർ", about: "ഏകദേശം " },
  mr: { rupees: "रुपये", km: "किलोमीटर", m: "मीटर", min: "मिनिटे", h: "तास", about: "सुमारे " },
  bn: { rupees: "টাকা", km: "কিলোমিটার", m: "মিটার", min: "মিনিট", h: "ঘণ্টা", about: "প্রায় " },
};

/** Markdown reply → natural spoken sentence in the given language. */
export function toSpeech(md: string, lang: Lang = "en") {
  const u = UNITS[lang];
  let s = md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_#>]/g, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*-\s+/gm, "")
    .replace(/₹\s?(\d+)/g, `$1 ${u.rupees}`)
    .replace(/~/g, u.about);
  if (lang === "en") {
    s = s
      .replace(/(\d)\s?km\b/g, `$1 ${u.km}`)
      .replace(/(\d)\s?m\b/g, `$1 ${u.m}`)
      .replace(/(\d)\s?min\b/g, `$1 ${u.min}`)
      .replace(/(\d)\s?h\b/g, `$1 ${u.h}`)
      .replace(/\bASI\b/g, "A S I")
      .replace(/\bUNESCO\b/g, "Unesco")
      .replace(/(\d(?:\s?[AP]M)?)\s*[–-]\s*(\d)/g, "$1 to $2")
      .replace(/:00\b/g, "");
  } else {
    s = s.replace(/(\d)\s?km\b/g, `$1 ${u.km}`).replace(/(\d)\s?m\b/g, `$1 ${u.m}`).replace(/:00\b/g, "");
  }
  return s
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\n+/g, ". ")
    .replace(/([.।!?])\s*\./g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function revokeAllBlobUrls() {
  for (const u of currentBlobUrls) URL.revokeObjectURL(u);
  currentBlobUrls = [];
}

export function stopSpeaking() {
  speakToken++;
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (player) {
    player.onplay = null;
    player.onended = null;
    player.onerror = null;
    try {
      player.pause();
      player.removeAttribute("src");
      player.load();
    } catch {
      /* ignore */
    }
  }
  revokeAllBlobUrls();
  activeUtterances = [];
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  }
}

/**
 * Split text for ultra-fast first-word playback:
 *   - First chunk is intentionally short (1 short sentence/clause, max ~75 chars)
 *     so Edge TTS finishes & begins playing in ~300–450ms.
 *   - Later chunks are grouped up to ~320 chars and pre-fetched ONLY AFTER
 *     chunk 0 starts playing, so nothing competes with chunk 0.
 */
function fastChunks(text: string): string[] {
  const sentences = text.match(/[^.!?।]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const out: string[] = [];
  let cur = "";

  const pushSentence = (s: string, limit: number) => {
    if (s.length <= limit) {
      if (!cur) {
        cur = s;
      } else if (cur.length + 1 + s.length <= limit) {
        cur = `${cur} ${s}`;
      } else {
        out.push(cur);
        cur = s;
      }
      return;
    }
    if (cur) {
      out.push(cur);
      cur = "";
    }
    let sub = "";
    for (const part of s.split(/(?<=[,;:])\s+/)) {
      if (sub && sub.length + 1 + part.length > limit) {
        out.push(sub);
        sub = part;
      } else {
        sub = sub ? `${sub} ${part}` : part;
      }
    }
    if (sub) cur = sub;
  };

  for (const s of sentences) {
    const limit = out.length === 0 ? 75 : 320;
    pushSentence(s, limit);
    // Flush the first short sentence/clause immediately so speech starts ASAP
    if (out.length === 0 && cur.length >= 16) {
      out.push(cur);
      cur = "";
    }
  }
  if (cur) out.push(cur);
  return out.length ? out : [text];
}

function speakWithBrowserFallback(
  text: string,
  lang: Lang,
  token: number,
  handlers: { onStart?: () => void; onEnd?: () => void },
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return handlers.onEnd?.();
  }
  const synth = window.speechSynthesis;
  const voice = chooseBrowserVoice(lang);
  const voicesKnown = synth.getVoices().length > 0;
  if (!voice && voicesKnown) return handlers.onEnd?.();

  const natural = !!voice && CLEAR.test(voice.name);
  const knownFemale = !!voice && FEMALE.test(voice.name);
  const parts = fastChunks(text);

  const startQueue = () => {
    if (token !== speakToken) return;
    try {
      synth.resume();
    } catch {
      /* ignore */
    }
    activeUtterances = [];
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? langMeta(lang).bcp47;
      u.rate = lang === "en" ? 0.98 : 0.94;
      u.pitch = natural || knownFemale ? 1 : 1.1;
      u.volume = 1;
      if (i === 0) u.onstart = () => token === speakToken && handlers.onStart?.();
      if (i === parts.length - 1) {
        const done = () => {
          if (token === speakToken) {
            activeUtterances = [];
            handlers.onEnd?.();
          }
        };
        u.onend = done;
        u.onerror = done;
      }
      activeUtterances.push(u);
      synth.speak(u);
    });
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    setTimeout(startQueue, 40);
  } else {
    startQueue();
  }
}

function ttsStreamUrl(text: string, lang: Lang) {
  return `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`;
}

async function prefetchChunkBlob(text: string, lang: Lang, signal: AbortSignal): Promise<string> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang }),
    signal,
  });
  if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  currentBlobUrls.push(url);
  return url;
}

/** Speak text in Mithra's female neural voice (progressive streaming + prefetch), with offline fallback. */
export function speak(text: string, lang: Lang = "en", handlers: { onStart?: () => void; onEnd?: () => void } = {}) {
  const clean = text.trim();
  if (!canSpeak() || !clean) return handlers.onEnd?.();

  stopSpeaking();
  const token = speakToken;
  const a = getPlayer();

  if (!a || navigator.onLine === false) {
    speakWithBrowserFallback(clean, lang, token, handlers);
    return;
  }

  const ctrl = new AbortController();
  currentAbort = ctrl;
  const parts = fastChunks(clean);

  // Pre-fetch subsequent chunks in the background while chunk 0 streams immediately
  const prefetched = new Map<number, Promise<string>>();
  const ensurePrefetch = (idx: number) => {
    if (idx < parts.length && !prefetched.has(idx)) {
      prefetched.set(idx, prefetchChunkBlob(parts[idx], lang, ctrl.signal));
    }
  };

  const playIndex = async (idx: number) => {
    if (token !== speakToken) return;
    if (idx >= parts.length) {
      revokeAllBlobUrls();
      handlers.onEnd?.();
      return;
    }

    try {
      let src: string;
      if (idx === 0) {
        // Give chunk 0 100% exclusive priority — DO NOT prefetch chunk 1 until
        // chunk 0 is actually playing out loud (in onplay below).
        src = ttsStreamUrl(parts[0], lang);
      } else {
        ensurePrefetch(idx);
        src = await prefetched.get(idx)!;
      }
      if (token !== speakToken) return;

      a.onplay = () => {
        if (token !== speakToken) return;
        if (idx === 0) handlers.onStart?.();
        // Now that audio is playing out loud, silently prefetch the next chunk
        ensurePrefetch(idx + 1);
      };
      a.onended = () => {
        if (token === speakToken) void playIndex(idx + 1);
      };
      a.onerror = () => {
        if (token !== speakToken) return;
        revokeAllBlobUrls();
        if (idx === 0) {
          speakWithBrowserFallback(clean, lang, token, handlers);
        } else {
          handlers.onEnd?.();
        }
      };
      a.src = src;
      await a.play();
    } catch (err) {
      if (token !== speakToken) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      revokeAllBlobUrls();
      if (idx === 0) {
        speakWithBrowserFallback(clean, lang, token, handlers);
      } else {
        handlers.onEnd?.();
      }
    }
  };

  void playIndex(0);
}
