"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS } from "@/lib/i18n";
import { IconChevronRight } from "@/components/kiosk/icons";
import { setLanguage, useLang, useT } from "./LanguageProvider";

/** Top-bar button: shows the current language, opens the list of languages. */
export default function LanguageSwitcher() {
  const lang = useLang();
  const tr = useT();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !boxRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${tr("language")}: ${current.native}`}
        className="glass-strong press flex h-11 items-center gap-2 rounded-full pl-3 pr-3.5 text-[15px] font-bold text-ink hover:border-primary/40"
      >
        <IconGlobe />
        <span className="max-w-[7.5rem] truncate">{current.native}</span>
        <IconChevronRight size={16} className={`text-muted transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>

      {open && (
        <div className="rise absolute right-0 top-[calc(100%+8px)] z-50 w-[min(18rem,calc(100vw-2rem))] rounded-[22px] bg-white p-2 shadow-[var(--shadow)]">
          <p className="px-3 pb-1.5 pt-1 text-[12px] font-bold uppercase tracking-wide text-faint">{tr("choose_language")}</p>
          <ul role="listbox" aria-label={tr("choose_language")} className="grid gap-0.5">
            {LANGS.map((l) => {
              const selected = l.code === lang;
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    lang={l.bcp47}
                    onClick={() => {
                      setLanguage(l.code);
                      setOpen(false);
                    }}
                    className={`press flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left ${
                      selected ? "bg-primary-soft text-primary-ink" : "text-ink hover:bg-primary-soft/60"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-bold leading-tight">{l.native}</span>
                      {l.code !== "en" && <span className="block text-[12px] font-medium text-muted">{l.english}</span>}
                    </span>
                    {selected && (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function IconGlobe() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}
