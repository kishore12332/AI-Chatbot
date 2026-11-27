"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS, type Lang } from "@/lib/i18n";
import { getVoiceInfo, NEURAL_VOICES, speak, stopSpeaking, unlockAudio, warmUpVoices, type VoiceInfo } from "./voice";
import { IconMic, IconSpeaker, IconStop } from "./icons";

const SAMPLES: Record<Lang, string> = {
  en: "Hello traveler! I am Mithra, your Mahabalipuram tourism guide.",
  ta: "வணக்கம்! நான் மித்ரா, உங்கள் மாமல்லபுரம் சுற்றுலா வழிகாட்டி.",
  te: "నమస్కారం! నేను మిత్ర, మీ మహాబలిపురం పర్యాటక మార్గదర్శిని.",
  hi: "नमस्ते! मैं मित्रा हूँ, आपकी महाबलीपुरम पर्यटन गाइड।",
  ml: "നമസ്കാരം! ഞാൻ മിത്ര, നിങ്ങളുടെ മഹാബലിപുരം ടൂറിസം ഗൈഡ്.",
  mr: "नमस्कार! मी मित्रा, तुमची महाबलीपुरम पर्यटन मार्गदर्शक.",
  bn: "নমস্কার! আমি মিত্রা, আপনার মহাবলীপুরম ভ্রমণ গাইড।",
};

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognizer(): SpeechRec | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

type MicState = { status: "idle" | "listening" | "done" | "error"; text: string };

export default function VoiceCheck() {
  const [infos, setInfos] = useState<Record<Lang, VoiceInfo> | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);
  const [secureOk, setSecureOk] = useState<boolean | null>(null);
  const [hasMic, setHasMic] = useState<boolean | null>(null);
  const [speakingLang, setSpeakingLang] = useState<Lang | null>(null);
  const [micByLang, setMicByLang] = useState<Partial<Record<Lang, MicState>>>({});
  const recRef = useRef<SpeechRec | null>(null);
  const activeMicLang = useRef<Lang | null>(null);

  useEffect(() => {
    const refresh = () => {
      const next = {} as Record<Lang, VoiceInfo>;
      for (const l of LANGS) next[l.code] = getVoiceInfo(l.code);
      setInfos(next);
      setOnline(navigator.onLine !== false);
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser feature detection after hydration
    setSecureOk(window.isSecureContext);
    setHasMic(!!getRecognizer());
    refresh();
    const stopWarm = warmUpVoices(refresh);
    const retry = setTimeout(refresh, 800);

    return () => {
      clearTimeout(retry);
      stopWarm();
      stopSpeaking();
      recRef.current?.stop();
    };
  }, []);

  const playSample = (lang: Lang) => {
    if (speakingLang === lang) {
      stopSpeaking();
      setSpeakingLang(null);
      return;
    }
    unlockAudio();
    recRef.current?.stop();
    setSpeakingLang(lang);
    speak(SAMPLES[lang], lang, {
      onStart: () => setSpeakingLang(lang),
      onEnd: () => setSpeakingLang((cur) => (cur === lang ? null : cur)),
    });
  };

  const testMic = (lang: Lang, bcp47: string) => {
    if (activeMicLang.current === lang && recRef.current) {
      recRef.current.stop();
      return;
    }
    recRef.current?.stop();
    stopSpeaking();
    setSpeakingLang(null);

    const rec = getRecognizer();
    if (!rec) {
      setMicByLang((m) => ({ ...m, [lang]: { status: "error", text: "Speech recognition not supported in this browser." } }));
      return;
    }

    rec.lang = bcp47;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let heard = "";

    rec.onresult = (e) => {
      heard = Array.from({ length: e.results.length }, (_, i) => e.results[i][0].transcript).join(" ");
      setMicByLang((m) => ({ ...m, [lang]: { status: "listening", text: heard } }));
    };
    rec.onerror = (e) => {
      const code = e.error ?? "unknown";
      const hint =
        code === "not-allowed"
          ? "Microphone permission blocked — allow microphone access in the address bar."
          : code === "no-speech"
            ? "No speech heard — try speaking right after tapping Test mic."
            : code === "network"
              ? "Network error — speech recognition needs an internet connection."
              : `Mic error: ${code}`;
      setMicByLang((m) => ({ ...m, [lang]: { status: "error", text: hint } }));
      activeMicLang.current = null;
      recRef.current = null;
    };
    rec.onend = () => {
      setMicByLang((m) => {
        const prev = m[lang];
        if (prev?.status === "error") return m;
        return {
          ...m,
          [lang]: heard.trim()
            ? { status: "done", text: `Heard: "${heard.trim()}"` }
            : { status: "idle", text: "Stopped (nothing heard)." },
        };
      });
      activeMicLang.current = null;
      recRef.current = null;
    };

    recRef.current = rec;
    activeMicLang.current = lang;
    setMicByLang((m) => ({ ...m, [lang]: { status: "listening", text: "Listening… speak now" } }));
    rec.start();
  };

  const offlineReadyCount = infos ? LANGS.filter((l) => infos[l.code]?.chosen).length : 0;

  return (
    <div className="space-y-6">
      {/* Device summary */}
      <section className="glass-strong rounded-[22px] p-5">
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[32px]">Kiosk Voice &amp; Mic Check</h1>
        <p className="mt-1 text-[15px] text-muted">
          Tests Mithra&apos;s built-in female neural voices (works in Chrome, Edge, Safari &amp; Android) and microphone recognition for all 7 languages.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <StatusTile
            label="Neural Voices (/api/tts)"
            ok={online === true}
            warn={online === false}
            pending={online === null}
            detail={
              online === null
                ? "Checking…"
                : online
                  ? `7 / 7 languages ready · ${offlineReadyCount}/7 offline fallback`
                  : `Offline mode (${offlineReadyCount}/${LANGS.length} local browser voices)`
            }
          />
          <StatusTile
            label="HTTPS / Localhost"
            ok={secureOk === true}
            pending={secureOk === null}
            detail={
              secureOk === null
                ? "Checking…"
                : secureOk
                  ? "Secure context — mic allowed"
                  : "Plain HTTP — mic will be blocked"
            }
          />
          <StatusTile
            label="Microphone (STT)"
            ok={hasMic === true}
            pending={hasMic === null}
            detail={
              hasMic === null
                ? "Checking…"
                : hasMic
                  ? "Supported in this browser"
                  : "Not supported (use Chrome or Edge)"
            }
          />
        </div>
      </section>

      {/* Per-language check */}
      <section className="space-y-3" aria-label="Language voice checks">
        {LANGS.map((l) => {
          const info = infos?.[l.code];
          const mic = micByLang[l.code];
          const isSpeaking = speakingLang === l.code;
          const isListening = mic?.status === "listening";
          const canPlay = online !== false || !!info?.chosen;

          return (
            <article key={l.code} className="glass-strong rounded-[20px] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[18px] font-extrabold text-ink">
                      {l.native} <span className="font-semibold text-muted">({l.english})</span>
                    </h2>
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] font-bold text-primary-ink">
                      {l.bcp47}
                    </span>
                    {canPlay ? (
                      <span className="rounded-full bg-[var(--green-soft)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--green)]">
                        Voice ready
                      </span>
                    ) : (
                      <span className="rounded-full bg-[var(--amber-soft)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--amber)]">
                        Offline voice missing
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[13.5px] text-muted">
                    Primary: <strong className="text-ink">{NEURAL_VOICES[l.code]}</strong>
                    {info?.chosen ? ` · Offline fallback: ${info.chosen.name}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canPlay}
                    onClick={() => playSample(l.code)}
                    className={`press inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[14px] font-bold transition-colors disabled:opacity-45 ${
                      isSpeaking
                        ? "bg-primary text-white"
                        : "border border-line bg-white text-ink hover:border-primary/50"
                    }`}
                  >
                    {isSpeaking ? <IconStop size={17} /> : <IconSpeaker size={17} />}
                    {isSpeaking ? "Stop" : "Play sample"}
                  </button>

                  <button
                    type="button"
                    disabled={!hasMic}
                    onClick={() => testMic(l.code, l.bcp47)}
                    className={`press inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[14px] font-bold transition-colors disabled:opacity-45 ${
                      isListening
                        ? "bg-[var(--rose)] text-white"
                        : "border border-line bg-white text-ink hover:border-primary/50"
                    }`}
                  >
                    <IconMic size={17} />
                    {isListening ? "Stop mic" : "Test mic"}
                  </button>
                </div>
              </div>

              <p className="mt-2.5 rounded-xl bg-white/60 px-3 py-2 text-[14px] text-ink">
                <span className="font-bold text-muted">Sample: </span>
                {SAMPLES[l.code]}
              </p>

              {mic?.text && (
                <p
                  className={`mt-2 text-[13.5px] font-semibold ${
                    mic.status === "error"
                      ? "text-[var(--rose)]"
                      : mic.status === "done"
                        ? "text-[var(--green)]"
                        : "text-primary-ink"
                  }`}
                >
                  {mic.text}
                </p>
              )}
            </article>
          );
        })}
      </section>

      {/* Plain-English setup guide */}
      <section className="glass-strong rounded-[22px] p-5 text-[14px] leading-relaxed text-muted">
        <h2 className="text-[16px] font-extrabold text-ink">Quick setup reminders</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong className="text-ink">Speaking (all 7 languages):</strong> Powered automatically by{" "}
            <strong className="text-ink">/api/tts</strong> in Chrome, Edge, Safari, and Android — no Windows/Android voice pack install needed when internet is on.
          </li>
          <li>
            <strong className="text-ink">Microphone:</strong> Works in <strong className="text-ink">Chrome</strong> and{" "}
            <strong className="text-ink">Edge</strong> on <strong className="text-ink">localhost</strong> or{" "}
            <strong className="text-ink">HTTPS</strong>. Tap Test mic once and click Allow.
          </li>
          <li>
            <strong className="text-ink">Still silent?</strong> Check your device volume, make sure the browser tab isn&apos;t muted, and tap anywhere on the page once.
          </li>
        </ul>
      </section>
    </div>
  );
}

function StatusTile({
  label,
  ok,
  warn,
  pending,
  detail,
}: {
  label: string;
  ok: boolean;
  warn?: boolean;
  pending?: boolean;
  detail: string;
}) {
  const badge = pending
    ? "bg-line text-muted"
    : ok
      ? "bg-[var(--green-soft)] text-[var(--green)]"
      : warn
        ? "bg-[var(--amber-soft)] text-[var(--amber)]"
        : "bg-[#fde6ea] text-[var(--rose)]";
  const text = pending ? "Checking" : ok ? "Ready" : warn ? "Offline" : "Action needed";
  return (
    <div className="rounded-2xl border border-line bg-white/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13.5px] font-extrabold text-ink">{label}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badge}`}>{text}</span>
      </div>
      <p className="mt-1 text-[13px] text-muted">{detail}</p>
    </div>
  );
}
