"use client";

import { useEffect, useState } from "react";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { IconSpeaker, IconStop } from "./icons";
import { speak, stopSpeaking, toSpeech, unlockAudio, warmUpServerVoice, warmUpVoices } from "./voice";

/**
 * The guide's first chat message on a place page. The 🔊 button reads the intro + full story
 * aloud using the browser's built-in text-to-speech (free, works offline
 * on most devices) in Mithra's female voice for the chosen language.
 * "Read more" expands the full story as text.
 */
export default function GuideBubble({ intro, story }: { intro: string; story: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [more, setMore] = useState(false);
  const lang = useLang();
  const tr = useT();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection after hydration
    setCanSpeak(true);
    const unwarm = warmUpVoices();
    return () => {
      unwarm();
      stopSpeaking();
    };
  }, []);

  // Switching language stops the old voice and pre-warms the new language's neural socket
  useEffect(() => {
    stopSpeaking();
    warmUpServerVoice(lang);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the button when the language changes
    setSpeaking(false);
  }, [lang]);

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    unlockAudio();
    setSpeaking(true);
    // Same female voice as the chat (see voice.ts)
    speak(toSpeech(`${intro} ${story}`, lang), lang, { onEnd: () => setSpeaking(false) });
  };

  return (
    <div className="flex items-start gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
      <img
        src="/guide/guide-avatar.webp"
        alt={tr("guide_name_alt")}
        className={`object-cover size-9 shrink-0 rounded-full border-2 border-white bg-primary-soft ${speaking ? "ring-4 ring-primary/40 motion-safe:animate-pulse" : ""}`}
      />
      <div className="min-w-0 max-w-[85%] rounded-[20px] rounded-tl-md bg-white px-4 py-2.5 shadow-[var(--shadow-sm)]">
        <p className="text-[15px] leading-relaxed text-ink">{intro}</p>
        {more && <p className="rise mt-2 text-[14px] leading-relaxed text-muted">{story}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {canSpeak && (
            <button
              onClick={toggleSpeak}
              className={`press flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold ${
                speaking ? "bg-primary text-white" : "bg-primary-soft text-primary-ink"
              }`}
              aria-pressed={speaking}
            >
              {speaking ? <IconStop size={16} /> : <IconSpeaker size={16} />}
              {speaking ? tr("stop") : tr("listen")}
            </button>
          )}
          <button onClick={() => setMore((v) => !v)} className="rounded-full px-3 py-1.5 text-[13px] font-bold text-primary-ink hover:bg-primary-soft">
            {more ? tr("show_less") : tr("read_story")}
          </button>
        </div>
      </div>
    </div>
  );
}
