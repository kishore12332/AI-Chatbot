"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  DEFAULT_LANG,
  LANG_STORAGE_KEY,
  eventText,
  isLang,
  kioskText,
  langMeta,
  placeHighlights,
  placeText,
  t,
  type Lang,
  type MsgKey,
  type Vars,
} from "@/lib/i18n";

/**
 * The visitor's language, chosen with the switcher in the top bar.
 * Saved in this browser (localStorage), so it stays while moving between screens.
 * The server always renders English; an inline script (LangScript) hides the
 * page for an instant on reload so English never flashes before the switch.
 */

let current: Lang | null = null;
const listeners = new Set<() => void>();

function read(): Lang {
  if (current) return current;
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    current = isLang(v) ? v : DEFAULT_LANG;
  } catch {
    current = DEFAULT_LANG;
  }
  return current;
}

/** Change the language from anywhere (also used by the kiosk idle reset). */
export function setLanguage(lang: Lang) {
  current = lang;
  try {
    if (lang === DEFAULT_LANG) localStorage.removeItem(LANG_STORAGE_KEY);
    else localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* private mode — still switches for this visit */
  }
  window.speechSynthesis?.cancel();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const LangContext = createContext<Lang>(DEFAULT_LANG);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, read, () => DEFAULT_LANG);

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = langMeta(lang).bcp47;
    html.dataset.lang = lang;
    // Reveal the page once the saved language is on screen (see LangScript)
    if (lang === read()) html.classList.remove("i18n-wait");
  }, [lang]);

  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** `const tr = useT(); tr("hello")` */
export function useT() {
  const lang = useLang();
  return useCallback((key: MsgKey, vars?: Vars) => t(lang, key, vars), [lang]);
}

/** Translated UI text, usable inside Server Components: <Tx k="hello" /> */
export function Tx({ k, vars }: { k: MsgKey; vars?: Vars }) {
  const lang = useLang();
  return <>{t(lang, k, vars)}</>;
}

/** A place's name / intro / story… in the chosen language. */
export function PlaceTx({ id, field, fallback }: { id: string; field: "name" | "short" | "intro" | "detail" | "bestTime"; fallback: string }) {
  const lang = useLang();
  return <>{placeText(lang, id, field, fallback)}</>;
}

export function usePlaceHighlights(id: string, fallback: string[]) {
  return placeHighlights(useLang(), id, fallback);
}

export function EventTx({ id, field, fallback }: { id: string; field: "title" | "description"; fallback: string }) {
  const lang = useLang();
  return <>{eventText(lang, id, field, fallback)}</>;
}

export function KioskTx({ field, fallback }: { field: "name" | "fullName"; fallback: string }) {
  const lang = useLang();
  return <>{kioskText(lang, field, fallback)}</>;
}
