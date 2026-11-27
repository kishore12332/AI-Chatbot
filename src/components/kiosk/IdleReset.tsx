"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { setLanguage } from "@/components/i18n/LanguageProvider";
import { DEFAULT_LANG } from "@/lib/i18n";
import { RESET_EVENT } from "./AskGuide";

/**
 * Kiosk mode — for the touch screen at the information desk.
 * Turn it on once by opening  /?kiosk=1  (turn off with /?kiosk=0).
 * When on: after 2 minutes without a touch, the screen returns to Home and
 * clears the previous visitor's chat and switches back to English.
 * On personal phones/laptops (kiosk mode off) nothing is reset.
 */
const IDLE_MS = 2 * 60 * 1000;
const KEY = "kiosk.mode";

export default function IdleReset() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    const flag = params.get("kiosk");
    try {
      if (flag === "1") localStorage.setItem(KEY, "1");
      if (flag === "0") localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }, [params]);

  useEffect(() => {
    let on = false;
    try {
      on = localStorage.getItem(KEY) === "1";
    } catch {
      /* ignore */
    }
    if (!on) return;

    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        window.speechSynthesis?.cancel();
        window.dispatchEvent(new Event(RESET_EVENT)); // clear the AI chat too
        setLanguage(DEFAULT_LANG); // next visitor starts in English
        if (pathname !== "/") router.push("/");
      }, IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [pathname, router]);

  return null;
}
