"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { langMeta, placeText } from "@/lib/i18n";
import { chip, type Chip, type Sugg } from "@/lib/i18n/suggest";
import { IconChevronRight, IconClose, IconMic, IconRefresh, IconSend, IconSparkle, IconStop } from "./icons";
import { hasVoice, speak, stopSpeaking, toSpeech, unlockAudio, warmUpServerVoice, warmUpVoices } from "./voice";

/**
 * "Ask AI Guide" — the chat bar at the bottom of a screen plus the chat panel
 * it opens. Answers come from /api/chat — ChatGPT grounded in the kiosk
 * database (src/lib/kiosk/openai-guide.ts), with the offline code-built bot
 * (src/lib/kiosk/guide-brain.ts) as a fallback. Recent messages are sent along
 * so follow-up questions work.
 *
 *  - Type, tap a suggestion, or tap 🎤 and speak
 *  - "Thinking" dots, then the answer types out word by word
 *  - Every answer is read aloud automatically in Mithra's (female) voice,
 *    in the language chosen in the top bar (questions can be typed or spoken
 *    in that language too; chips show translated text but send English)
 *  - Place names in answers are tappable links to the place / directions screens
 *  - Remembers the place being discussed, so "how do I get there?" works
 */

type Msg = { role: "user" | "assistant"; content: string };
type Reply = { reply: string; suggestions: Chip[]; placeId?: string };

const OPEN_EVENT = "guide-chat:open";
export const RESET_EVENT = "kiosk:reset";

/** Open the chat from anywhere (e.g. the "Ask AI Guide" card on Home). */
export function openGuideChat(text?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { text } }));
}

export function AskGuideButton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={() => openGuideChat()} className={className}>
      {children}
    </button>
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Tiny Markdown: **bold**, *italic*, - lists, 1. lists, [text](/link) */
/* ------------------------------------------------------------------ */

function inline(text: string, onNavigate: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const href = m[2];
      const isDir = href.startsWith("/directions");
      out.push(
        <Link
          key={m.index}
          href={href}
          onClick={onNavigate}
          className={`mx-0.5 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 align-baseline text-[14px] font-bold ${
            isDir ? "bg-primary text-white" : "bg-primary-soft text-primary-ink"
          } hover:brightness-95`}
        >
          {m[1]}
          <IconChevronRight size={13} />
        </Link>,
      );
    } else if (m[3]) {
      out.push(<strong key={m.index} className="font-bold text-ink">{m[3]}</strong>);
    } else if (m[4]) {
      out.push(<em key={m.index} className="text-primary-ink not-italic font-semibold">{m[4]}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Markdown({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const L = list.ordered ? "ol" : "ul";
    blocks.push(
      <L key={blocks.length} className={`my-1.5 space-y-1 pl-5 ${list.ordered ? "list-decimal" : "list-disc"} marker:text-primary`}>
        {list.items.map((it, i) => (
          <li key={i}>{inline(it, onNavigate)}</li>
        ))}
      </L>,
    );
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const b = line.match(/^[-•]\s+(.*)$/);
    const n = line.match(/^\d+[.)]\s+(.*)$/);
    if (b || n) {
      const ordered = !!n;
      if (list && list.ordered !== ordered) flush();
      if (!list) list = { ordered, items: [] };
      list.items.push((b ?? n)![1]);
      continue;
    }
    flush();
    if (line) blocks.push(<p key={blocks.length} className="my-1">{inline(line, onNavigate)}</p>);
  }
  flush();
  return <>{blocks}</>;
}

/** Split into "words" without breaking a [link](…) or **bold** in half while typing. */
const typingTokens = (md: string) => md.match(/\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\s+|[^\s[*]+|[[*]/g) ?? [md];

/* ------------------------------------------------------------------ */

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
};

function getRecognizer(): SpeechRec | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

export default function AskGuide({
  placeId,
  placeName,
  suggestions: initialSuggestions,
  sticky,
  intro,
}: {
  placeId?: string;
  placeName?: string;
  suggestions: readonly Sugg[];
  /** Keep the bar pinned to the bottom of the screen while scrolling. */
  sticky?: boolean;
  /**
   * Inline mode: render the whole conversation inside the parent card (no
   * bottom bar, no pop-up). `intro` = the guide's opening messages.
   */
  intro?: ReactNode;
}) {
  const inline = intro !== undefined;
  const lang = useLang();
  const tr = useT();
  const startChips = useMemo(() => initialSuggestions.map((s) => chip(lang, s)), [initialSuggestions, lang]);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [answerChips, setAnswerChips] = useState<Chip[] | null>(null); // null → the screen's starting chips
  const suggestions = answerChips ?? startChips;
  const [voiceOk, setVoiceOk] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelInputRef = useRef<HTMLInputElement>(null);
  const runRef = useRef(0); // increments to cancel an answer that is still typing
  const busyRef = useRef(false);
  const lastPlaceRef = useRef<string | undefined>(placeId);
  const historyRef = useRef<Msg[]>([]); // finished turns sent to ChatGPT for context
  const recRef = useRef<SpeechRec | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection after hydration
    setCanListen(!!getRecognizer());
  }, []);

  // Is there a voice for this language on this device? + pre-warm server neural TTS socket
  useEffect(() => {
    const check = () => setVoiceOk(hasVoice(lang));
    check();
    warmUpServerVoice(lang);
    return warmUpVoices(check);
  }, [lang]);

  // New language: stop the old voice, show chips in the new language
  useEffect(() => {
    stopSpeaking();
    recRef.current?.stop();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the language changes
    setSpeaking(false);
    setAnswerChips(null);
  }, [lang]);

  const silence = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  const reset = useCallback(() => {
    runRef.current++;
    busyRef.current = false;
    silence();
    setMessages([]);
    setAnswerChips(null);
    setDraft("");
    setBusy(false);
    setThinking(false);
    lastPlaceRef.current = placeId;
    historyRef.current = [];
  }, [placeId, silence]);

  // New language → start a fresh conversation (old messages + ChatGPT memory were in the old language)
  const langRef = useRef(lang);
  useEffect(() => {
    if (langRef.current === lang) return;
    langRef.current = lang;
    reset();
  }, [lang, reset]);

  /** `text` goes to the chatbot; `label` (a chip's translated text) is what the visitor sees. */
  const send = useCallback(
    async (text: string, label?: string) => {
      const q = text.trim();
      if (!q || busyRef.current) return;
      unlockAudio();
      setMicError(null);
      const run = ++runRef.current;
      busyRef.current = true;
      setOpen(true);
      setDraft("");
      silence();
      setBusy(true);
      setThinking(true);
      setMessages((m) => [...m, { role: "user", content: label ?? q }]);

      const started = Date.now();
      let data: Reply;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: q, history: historyRef.current.slice(-6), placeId, lastPlaceId: lastPlaceRef.current, lang }),
        });
        if (!res.ok) throw new Error(String(res.status));
        data = await res.json();
      } catch {
        data = { reply: tr("chat_error"), suggestions: startChips };
      }
      if (data.placeId) lastPlaceRef.current = data.placeId;
      if (run !== runRef.current) return;
      historyRef.current = [...historyRef.current, { role: "user" as const, content: label ?? q }, { role: "assistant" as const, content: data.reply }].slice(-12);

      // Start streaming voice immediately as soon as the reply arrives, and sync the
      // answer's reveal with the first spoken syllable (capped at 650ms so text never feels slow).
      const spoken = toSpeech(data.reply, lang);
      let resolveVoiceStart: (() => void) | null = null;
      const voiceReady = spoken
        ? new Promise<void>((res) => {
            resolveVoiceStart = res;
          })
        : Promise.resolve();
      if (spoken) {
        setSpeaking(true);
        speak(spoken, lang, {
          onStart: () => {
            resolveVoiceStart?.();
            if (run === runRef.current) setSpeaking(true);
          },
          onEnd: () => {
            resolveVoiceStart?.();
            if (run === runRef.current) setSpeaking(false);
          },
        });
      }

      // Wait briefly until voice starts (or max 650ms) so text and voice start in sync!
      const maxWait = Math.max(0, 650 - (Date.now() - started));
      await Promise.race([voiceReady, sleep(maxWait)]);
      if (run !== runRef.current) return;
      setThinking(false);
      setMessages((m) => [...m, { role: "assistant", content: "" }]);
      const tokens = typingTokens(data.reply);
      let shown = "";
      for (let i = 0; i < tokens.length; i++) {
        shown += tokens[i];
        if (/\S/.test(tokens[i])) {
          const snapshot = shown;
          setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: snapshot }]);
          await sleep(tokens.length > 120 ? 14 : 26);
          if (run !== runRef.current) return;
        }
      }
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: data.reply }]);
      setAnswerChips(data.suggestions?.length ? data.suggestions : null);
      busyRef.current = false;
      setBusy(false);
    },
    [placeId, silence, lang, tr, startChips],
  );

  // Open requests from elsewhere (Home card) + kiosk idle reset
  useEffect(() => {
    const onOpen = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      setOpen(true);
      if (text) void send(text);
    };
    const onReset = () => {
      reset();
      setOpen(false);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener(RESET_EVENT, onReset);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener(RESET_EVENT, onReset);
    };
  }, [send, reset]);

  // Auto-scroll as the answer types (inline: keep the intro in view until a question is asked)
  useEffect(() => {
    const el = scrollRef.current;
    if (el && (!inline || messages.length || thinking)) el.scrollTo({ top: el.scrollHeight, behavior: inline ? "smooth" : "auto" });
  }, [messages, thinking, open, inline]);

  const panelOpen = open && !inline;

  // Esc closes; lock page scroll while the panel is open
  useEffect(() => {
    if (!panelOpen) return;
    warmUpServerVoice(lang);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => panelInputRef.current?.focus({ preventScroll: true }), 50);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [panelOpen, lang]);

  // Closing the panel stops the voice; leaving the page stops everything
  useEffect(() => {
    if (!open && !inline) stopSpeaking();
  }, [open, inline]);
  useEffect(
    () => () => {
      runRef.current++;
      recRef.current?.stop();
      stopSpeaking();
    },
    [],
  );

  const listen = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognizer();
    if (!rec) return;
    rec.lang = langMeta(lang).bcp47;
    rec.interimResults = true;
    let heard = "";
    rec.onresult = (e) => {
      heard = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(" ");
      setDraft(heard);
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (heard.trim()) void send(heard);
    };
    rec.onerror = (e: { error?: string }) => {
      setListening(false);
      recRef.current = null;
      const code = e?.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicError("Microphone permission blocked — allow mic access in the browser address bar.");
      } else if (code === "no-speech") {
        setMicError("Didn't hear anything — tap the mic and speak clearly.");
      } else if (code === "network") {
        setMicError("Mic needs an internet connection to recognize speech.");
      } else if (code && code !== "aborted") {
        setMicError(`Microphone error (${code}). Try typing or check mic permissions.`);
      }
    };
    setMicError(null);
    unlockAudio();
    recRef.current = rec;
    setListening(true);
    silence();
    setOpen(true);
    rec.start();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  const localName = placeName && placeId ? placeText(lang, placeId, "name", placeName) : placeName;
  const placeholder = localName ? tr("chat_ph_place", { name: localName }) : tr("chat_ph");

  const inputRow = (variant: "bar" | "panel") => (
    <form onSubmit={submit} className="flex items-center gap-2">
      <IconSparkle size={22} className="ml-2 shrink-0 text-primary" />
      <input
        ref={variant === "panel" ? panelInputRef : undefined}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={variant === "bar" ? () => setOpen(true) : undefined}
        placeholder={listening ? tr("listening_ph") : variant === "panel" ? tr("type_q") : placeholder}
        aria-label={tr("ask_aria")}
        lang={langMeta(lang).bcp47}
        enterKeyHint="send"
        maxLength={300}
        className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-ink outline-none placeholder:text-muted focus-visible:outline-none sm:text-[16px]"
      />
      {speaking && (
        <button
          type="button"
          onClick={silence}
          aria-label={tr("stop")}
          className="press flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--rose)] px-3 text-[13px] font-bold text-white shadow-[var(--shadow-sm)] hover:brightness-95"
        >
          <IconStop size={14} className="fill-current" />
          <span>{tr("stop")}</span>
        </button>
      )}
      {canListen && (
        <button
          type="button"
          onClick={listen}
          aria-label={listening ? tr("stop_listen") : tr("speak_q")}
          aria-pressed={listening}
          className={`press grid size-11 shrink-0 place-items-center rounded-full ${listening ? "bg-[var(--rose)] text-white motion-safe:animate-pulse" : "text-primary-ink hover:bg-primary-soft"}`}
        >
          <IconMic size={22} />
        </button>
      )}
      <button
        type="submit"
        disabled={busy || !draft.trim()}
        aria-label={tr("send")}
        className="press grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--primary-2)] to-[var(--primary)] text-white shadow-[var(--shadow-sm)] disabled:opacity-50"
      >
        <IconSend size={20} />
      </button>
    </form>
  );

  const status = listening ? tr("st_listening") : thinking ? tr("st_thinking") : speaking ? tr("st_speaking") : busy ? tr("st_typing") : null;
  const voiceNote = micError ? (
    <p className="mt-1.5 text-center text-[12px] font-semibold text-[var(--rose)]">{micError}</p>
  ) : voiceOk === false && lang !== "en" ? (
    <p className="mt-1.5 text-center text-[12px] font-semibold text-[var(--amber)]">{tr("no_voice", { lang: langMeta(lang).native })}</p>
  ) : null;

  const conversation = (onNavigate: () => void) => (
    <>
      {messages.map((m, i) => (
        <Fragment key={i}>
          {m.role === "user" ? (
            <Bubble role="user">{m.content}</Bubble>
          ) : (
            <Bubble role="assistant">
              <Markdown text={m.content} onNavigate={onNavigate} />
            </Bubble>
          )}
        </Fragment>
      ))}

      {thinking && (
        <Bubble role="assistant">
          <span className="flex gap-1.5 py-2" aria-label={tr("thinking")}>
            {[0, 1, 2].map((d) => (
              <span key={d} className="size-2 rounded-full bg-primary/60 motion-safe:animate-bounce" style={{ animationDelay: `${d * 140}ms` }} />
            ))}
          </span>
        </Bubble>
      )}

      {!busy && (
        <div className="rise flex flex-wrap gap-2 pl-11">
          {suggestions.map((s) => (
            <button key={s.q} onClick={() => void send(s.q, s.label)} className="press rounded-full border border-primary/25 bg-white px-3.5 py-2 text-[13px] font-semibold text-primary-ink hover:bg-primary-soft">
              {s.label}
            </button>
          ))}
        </div>
      )}
    </>
  );

  if (inline)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Chat header */}
        <div className="flex items-center gap-3 border-b border-line pb-3">
          <span className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
            <img
              src="/guide/guide-avatar.webp"
              alt=""
              className={`object-cover size-11 rounded-full border-2 border-white bg-primary-soft ${speaking ? "ring-4 ring-primary/40 motion-safe:animate-pulse" : ""}`}
            />
            <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-white bg-[var(--green)]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[16px] font-extrabold leading-tight">
              {tr("card_ask")} <IconSparkle size={15} className="text-primary" />
            </p>
            <p className="truncate text-[13px] text-muted" aria-live="polite">
              {status ? <span className="font-semibold text-primary-ink">{status}</span> : tr("online")}
            </p>
          </div>
          {messages.length > 0 && (
            <button onClick={reset} className="press flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold text-primary-ink hover:bg-primary-soft">
              <IconRefresh size={16} /> {tr("new_chat")}
            </button>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="-mx-2 min-h-0 flex-1 space-y-3.5 overflow-y-auto px-2 py-4">
          {intro}
          {conversation(() => {})}
        </div>

        {/* Input */}
        <div className="border-t border-line pt-3">
          <div className="rounded-full bg-white p-1 pr-1.5 outline-2 outline-primary/25 [outline-style:solid]">{inputRow("panel")}</div>
          {voiceNote}
          <p className="mt-1.5 text-center text-[11px] text-faint">{tr("disclaimer")}</p>
        </div>
      </div>
    );

  return (
    <>
      {/* Bottom bar */}
      <div className={sticky ? "sticky bottom-3 z-30 mt-6 sm:bottom-5" : ""}>
        <div className="glass-strong rounded-full p-1.5 pr-2 outline-2 outline-primary/25 [outline-style:solid]">{inputRow("bar")}</div>
      </div>

      {/* Chat panel — portalled to <body> so parent animations (transform) can't trap position:fixed */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={tr("card_ask")}>
            <button aria-label={tr("close_chat")} className="absolute inset-0 bg-[#1d1a38]/35 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
            <div className="rise relative flex h-[88dvh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-[28px] bg-[#f7f5ff] shadow-[var(--shadow)] sm:h-[min(82dvh,780px)] sm:rounded-[28px]">
              {/* Header */}
              <div className="flex items-center gap-3 border-b border-line bg-white/80 px-4 py-3 sm:px-5">
                <span className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
                  <img
                    src="/guide/guide-avatar.webp"
                    alt=""
                    className={`object-cover size-11 rounded-full border-2 border-white bg-primary-soft ${speaking ? "ring-4 ring-primary/40 motion-safe:animate-pulse" : ""}`}
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-white bg-[var(--green)]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[17px] font-extrabold leading-tight">
                    {tr("card_ask")} <IconSparkle size={16} className="text-primary" />
                  </p>
                  <p className="truncate text-[13px] text-muted" aria-live="polite">
                    {status ? <span className="font-semibold text-primary-ink">{status}</span> : localName ? tr("asking_about", { name: localName }) : tr("chat_tagline")}
                  </p>
                </div>
                {messages.length > 0 && (
                  <button onClick={reset} className="press flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold text-primary-ink hover:bg-primary-soft">
                    <IconRefresh size={16} /> {tr("new_chat")}
                  </button>
                )}
                <button onClick={() => setOpen(false)} aria-label={tr("close")} className="press grid size-10 place-items-center rounded-full bg-primary-soft text-primary-ink">
                  <IconClose size={20} />
                </button>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
                <Bubble role="assistant">
                  <p className="my-1">
                    {localName ? tr("welcome_place", { name: localName }) : tr("welcome")}
                  </p>
                </Bubble>

                {conversation(() => setOpen(false))}
              </div>

              {/* Input */}
              <div className="border-t border-line bg-white/90 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3">
                <div className="rounded-full bg-[#f3f0ff] p-1 pr-1.5">{inputRow("panel")}</div>
                {voiceNote}
                <p className="mt-1.5 text-center text-[11px] text-faint">{tr("disclaimer")}</p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** One chat bubble. `avatar={false}` continues a run of guide messages without repeating her face. */
export function Bubble({ role, avatar = true, wide, children }: { role: "user" | "assistant"; avatar?: boolean; wide?: boolean; children: ReactNode }) {
  if (role === "user")
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-[20px] rounded-br-md bg-gradient-to-br from-[var(--primary-2)] to-[var(--primary)] px-4 py-2.5 text-[15px] text-white shadow-[var(--shadow-sm)]">
          {children}
        </div>
      </div>
    );
  return (
    <div className="flex items-start gap-2">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- static illustration
        <img src="/guide/guide-avatar.webp" alt="" className="object-cover size-9 shrink-0 rounded-full border-2 border-white bg-primary-soft" />
      ) : (
        <span className="w-9 shrink-0" />
      )}
      <div
        className={`min-w-0 ${wide ? "flex-1" : "max-w-[85%]"} rounded-[20px] ${avatar ? "rounded-tl-md" : ""} bg-white px-4 py-2.5 text-[15px] leading-relaxed text-ink shadow-[var(--shadow-sm)]`}
      >
        {children}
      </div>
    </div>
  );
}

