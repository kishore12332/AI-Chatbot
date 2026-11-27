"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { fmtDistance, fmtDuration, placeText, type MsgKey } from "@/lib/i18n";
import { FILTERS, type FilterGroup, type PlaceCard } from "@/lib/kiosk/types";
import { IconArrowRight, IconClose, IconSearch, IconWalk } from "./icons";

type Filter = "all" | FilterGroup;

export default function ExploreGrid({ places, back }: { places: PlaceCard[]; back: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lang = useLang();
  const tr = useT();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Search works on the English and the translated name / description
    const hay = (p: PlaceCard) => [p.name, p.short, placeText(lang, p.id, "name", ""), placeText(lang, p.id, "short", "")].join(" ").toLowerCase();
    return places.filter((p) => (filter === "all" || p.group === filter) && (!q || hay(p).includes(q)));
  }, [places, filter, query, lang]);

  const pills: { key: Filter; label: string }[] = [
    { key: "all", label: tr("all") },
    ...FILTERS.map((f) => ({ key: f.key, label: tr(`f_${f.key}` as MsgKey) })),
  ];

  return (
    <>
      {/* Header: back · title · search */}
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
        {back}
        <div className="text-center max-sm:col-span-3 max-sm:row-start-2">
          <h1 className="text-[28px] font-extrabold tracking-tight sm:text-[36px]">
            {tr("card_explore")} <span aria-hidden>🌿</span>
          </h1>
          <p className="mt-1 text-[15px] text-muted sm:text-base">{tr("explore_lead")}</p>
        </div>
        <button
          onClick={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setQuery("");
            else setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="glass-strong press col-start-3 grid size-12 place-items-center rounded-2xl text-ink"
          aria-label={searchOpen ? tr("close_search") : tr("search_places")}
          aria-expanded={searchOpen}
        >
          {searchOpen ? <IconClose /> : <IconSearch />}
        </button>
      </div>

      {searchOpen && (
        <div className="rise mx-auto mt-4 max-w-xl">
          <label className="glass-strong flex items-center gap-3 rounded-2xl px-4 py-3">
            <IconSearch className="text-muted" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("search_ph")}
              className="w-full bg-transparent text-base outline-none placeholder:text-faint"
              aria-label={tr("search_places")}
            />
          </label>
        </div>
      )}

      {/* Filter pills — scroll sideways on phones */}
      <div className="no-scrollbar -mx-4 mt-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2.5 py-1 sm:mx-auto sm:flex-wrap sm:justify-center sm:gap-3">
          {pills.map((p) => (
            <button key={p.key} className="pill press" aria-pressed={filter === p.key} onClick={() => setFilter(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      {shown.length ? (
        <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {shown.map((p, i) => (
            <li key={p.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <Card place={p} priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="glass-strong mx-auto mt-10 max-w-md rounded-3xl p-8 text-center">
          <p className="text-lg font-bold">{tr("no_match")}</p>
          <p className="mt-1 text-muted">{tr("no_match_sub")}</p>
          <button
            className="btn-ghost mt-4"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
          >
            {tr("show_all")}
          </button>
        </div>
      )}
    </>
  );
}

function Card({ place, priority }: { place: PlaceCard; priority: boolean }) {
  const lang = useLang();
  const tr = useT();
  const name = placeText(lang, place.id, "name", place.name);
  return (
    <article className="group relative aspect-[16/10] overflow-hidden rounded-[22px] border-[3px] border-white bg-line shadow-[var(--shadow)]">
      {place.image && (
        <Image
          src={place.image}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

      {/* Whole card opens the place */}
      <Link href={`/place/${place.id}`} className="absolute inset-0 z-10 rounded-[19px]" aria-label={tr("open_place", { name })} />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex items-end gap-3 p-4">
        <div className="min-w-0 flex-1 text-white">
          <h2 className="truncate text-[21px] font-extrabold leading-tight drop-shadow">{name}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="tag">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8 5.8 21.3l2.4-7.4L2 9.4h7.6z" />
              </svg>
              {tr(`f_${place.group}` as MsgKey)}
            </span>
            {place.walkMeters != null && place.walkSeconds != null && (
              <span className="flex items-center gap-1 text-[12px] font-semibold text-white/90">
                <IconWalk size={14} />
                {fmtDuration(place.walkSeconds, lang)} · {fmtDistance(place.walkMeters, lang)}
              </span>
            )}
          </div>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink shadow">
          <IconArrowRight size={18} />
        </span>
      </div>
    </article>
  );
}
