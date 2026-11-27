"use client";

import { fmtDistance, fmtDuration, kioskText, t } from "@/lib/i18n";
import { useT } from "./LanguageProvider";
import { useLang } from "./LanguageProvider";

/** Distance / duration in the chosen language — for Server Components. */
export function DistanceTx({ m }: { m: number }) {
  return <>{fmtDistance(m, useLang())}</>;
}
export function DurationTx({ s }: { s: number }) {
  return <>{fmtDuration(s, useLang())}</>;
}
/** "Hello, Traveler! 👋" — the last word and the waving hand never split onto separate lines. */
export function HelloTx() {
  const text = useT()("hello");
  const cut = text.lastIndexOf(" ");
  return (
    <>
      {text.slice(0, cut + 1)}
      <span className="whitespace-nowrap">
        {text.slice(cut + 1)}{" "}
        <span className="inline-block origin-[70%_70%] motion-safe:animate-[wave_2.4s_ease-in-out_1]">👋</span>
      </span>
    </>
  );
}

/** "Routes start from the …" with the kiosk name translated. */
export function KioskRoutesTx({ fallback }: { fallback: string }) {
  const lang = useLang();
  return <>{t(lang, "routes_from", { kiosk: kioskText(lang, "fullName", fallback) })}</>;
}
