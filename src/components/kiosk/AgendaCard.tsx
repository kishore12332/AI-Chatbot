"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { agendaPreview, buildAgenda, fmtClock, type AgendaItem } from "@/lib/kiosk/agenda";
import type { AgendaEvent } from "@/lib/kiosk/types";
import { eventText } from "@/lib/i18n";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { EventIcon, IconArrowRight, IconCalendar, IconChevronRight, IconClose } from "./icons";

type Agenda = ReturnType<typeof buildAgenda>;

/** Recalculate on mount and every minute so "Now / Next" stays correct all day. */
function useAgenda(events: AgendaEvent[]) {
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depends on the visitor's clock
    setAgenda(buildAgenda(events));
    const t = setInterval(() => setAgenda(buildAgenda(events)), 60000);
    return () => clearInterval(t);
  }, [events]);
  return agenda;
}

function Row({ item, compact }: { item: AgendaItem; compact?: boolean }) {
  const lang = useLang();
  const tr = useT();
  const body = (
    <>
      <span
        className={`w-[68px] shrink-0 text-[13px] sm:w-[74px] sm:text-[14px] font-semibold tabular-nums ${item.status === "done" ? "text-faint" : "text-ink"}`}
      >
        {item.label}
      </span>
      <span className="h-7 w-px shrink-0 bg-line" />
      <span className="grid size-8 shrink-0 place-items-center">
        <EventIcon name={item.icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`agenda-row line-clamp-2 text-[15px] font-semibold leading-snug ${item.status === "done" ? "text-faint line-through decoration-faint/40" : "text-ink"}`}>
          {eventText(lang, item.id, "title", item.title)}
        </span>
        {!compact && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{eventText(lang, item.id, "description", item.description)}</span>}
      </span>
      {item.status === "now" && (
        <span className="rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--green)]">{tr("now")}</span>
      )}
      {item.status === "next" && (
        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary-ink">{tr("next")}</span>
      )}
      {item.placeId && <IconChevronRight size={18} className="shrink-0 text-muted" />}
    </>
  );
  const cls = `flex items-center gap-3 py-2.5 ${compact ? "" : "px-1"}`;
  return item.placeId ? (
    <Link href={`/place/${item.placeId}`} className={`${cls} press rounded-lg hover:bg-white/50`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function AgendaCard({ events }: { events: AgendaEvent[] }) {
  const agenda = useAgenda(events);
  const tr = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const preview = agenda ? agendaPreview(agenda.items) : [];

  return (
    <section className="glass-strong flex flex-col rounded-[22px] p-4 sm:p-5" aria-labelledby="agenda-title">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 id="agenda-title" className="agenda-title flex min-w-0 items-center gap-2.5 text-[17px] font-extrabold leading-tight text-ink">
          <IconCalendar className="shrink-0 text-primary" />
          {tr("agenda_title")}
        </h2>
        <button onClick={() => setOpen(true)} className="flex shrink-0 items-center gap-1 rounded-lg px-1 text-[13px] font-bold text-primary-ink">
          {/* Indian-language labels are longer — the short label keeps the header on one line */}
          <span className={lang === "en" ? "sm:hidden" : ""}>{tr("view_all")}</span>
          {lang === "en" && <span className="hidden sm:inline">{tr("view_full")}</span>} <IconArrowRight size={15} />
        </button>
      </div>
      <div className="flex flex-1 flex-col justify-around divide-y divide-line">
        {agenda
          ? preview.map((item) => <Row key={item.id} item={item} compact />)
          : Array.from({ length: 4 }, (_, i) => <div key={i} className="my-2 h-8 animate-pulse rounded-lg bg-line/60" />)}
      </div>

      {open && agenda && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="full-agenda-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1d1a38]/35 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setOpen(false)}
        >
          <div
            className="rise max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl sm:rounded-[28px] sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <h2 id="full-agenda-title" className="text-xl font-extrabold">
                  {tr("today_in")}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {tr("sun_line", { rise: fmtClock(agenda.sun.sunrise), set: fmtClock(agenda.sun.sunset) })}
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-ink" aria-label={tr("close")}>
                <IconClose />
              </button>
            </div>
            <div className="divide-y divide-line">
              {agenda.items.map((item) => (
                <Row key={item.id} item={item} />
              ))}
            </div>
            <p className="mt-4 rounded-xl bg-primary-soft px-4 py-3 text-[13px] text-muted">
              {tr("agenda_note")}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
