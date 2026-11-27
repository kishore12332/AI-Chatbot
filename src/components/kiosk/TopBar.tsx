"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { langMeta } from "@/lib/i18n";
import { SITE } from "@/lib/kiosk/agenda";

/**
 * Home header: logo + name on the left; live date, time, and the language
 * switcher on the right. Time is always shown in India time, refreshed every 15 seconds.
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  const tr = useT();
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-xl" aria-label={tr("home")}>
      <svg width={compact ? 40 : 52} height={compact ? 28 : 36} viewBox="0 0 52 36" aria-hidden>
        <path d="M2 34 L18 8 L26 20 L32 12 L50 34 Z" fill="#fff" />
        <path d="M18 8 L22 14.5 L18 13 L14.5 14.6 Z M32 12 L35 16 L32 15.2 L29.5 16 Z" fill="#c9bcff" />
        <path d="M2 34 L18 8 L26 20 L32 12 L50 34" fill="none" stroke="#5b3df0" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M6 34 C 16 28, 30 30, 46 34" stroke="#5b3df0" strokeWidth="2" fill="none" />
      </svg>
      <span className={`font-extrabold leading-[1.05] tracking-tight text-ink ${compact ? "text-[15px]" : "text-lg"}`}>
        {tr("logo_1")}
        <br />
        <span className="font-semibold text-muted">{tr("logo_2")}</span>
      </span>
    </Link>
  );
}

export function Clock() {
  const lang = useLang();
  const [now, setNow] = useState<Date | null>(null);
  const [dateFmt, timeFmt] = useMemo(() => {
    const loc = langMeta(lang).bcp47;
    return [
      new Intl.DateTimeFormat(loc, { timeZone: SITE.tz, month: "short", day: "numeric", year: "numeric", numberingSystem: "latn" }),
      new Intl.DateTimeFormat("en-IN", { timeZone: SITE.tz, hour: "2-digit", minute: "2-digit", hour12: true }),
    ];
  }, [lang]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start the clock after hydration
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className="inline-block h-5 w-40" />;
  return (
    <span className="flex items-center gap-3 text-[15px] font-semibold text-ink">
      <span>{dateFmt.format(now)}</span>
      <span className="h-4 w-px bg-ink/20" />
      <span className="tabular-nums">{timeFmt.format(now).toUpperCase()}</span>
    </span>
  );
}

export default function TopBar() {
  return (
    <header className="flex items-center justify-between gap-4">
      <Logo />
      <div className="flex items-center gap-3 rounded-full px-1 sm:gap-5">
        <span className="hidden md:inline">
          <Clock />
        </span>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
