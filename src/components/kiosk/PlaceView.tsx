"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { difficultyLabel, fmtDistance, fmtDuration, kioskText, placeHighlights, placeText, type MsgKey } from "@/lib/i18n";
import { fmtHour } from "@/lib/kiosk/format";
import type { Fee, Kiosk, PlaceDetail } from "@/lib/kiosk/types";
import AskGuide, { Bubble } from "./AskGuide";
import GuideBubble from "./GuideBubble";
import { IconBars, IconClock, IconSend, IconStar, IconTicket, IconWalk } from "./icons";
import PlaceGallery from "./PlaceGallery";

/** Screen 3 body — place details told by the guide as a chat, in the visitor's language. */
export default function PlaceView({ place, kiosk }: { place: PlaceDetail; kiosk: Kiosk }) {
  const lang = useLang();
  const tr = useT();
  const name = placeText(lang, place.id, "name", place.name);
  const highlights = placeHighlights(lang, place.id, place.highlights);

  const hours = place.hours
    ? place.hours.open === "00:00" && place.hours.close === "23:59"
      ? tr("open_all_day")
      : `${fmtHour(place.hours.open)} – ${fmtHour(place.hours.close)}`
    : tr("check_locally");

  const placeRef = { id: place.id, name: place.name };

  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-6">
      <PlaceGallery images={place.images} name={name} />

      {/* Details are told as a chat with Mithra — visitors can ask follow-up questions right here */}
      <section className="glass rise flex h-[78dvh] min-h-[560px] flex-col rounded-[26px] p-4 [animation-delay:60ms] sm:p-6 lg:sticky lg:top-4 lg:h-[calc(100dvh-7rem)] lg:max-h-[860px]">
        <div className="pb-3">
          <div className="min-w-0">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-[34px]">{name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[15px] text-muted">
              <span className="font-semibold text-primary-ink">{tr(`f_${place.group}` as MsgKey)}</span>
              {place.walkMeters != null && (
                <>
                  <span aria-hidden>•</span>
                  {tr("from_kiosk", { dist: fmtDistance(place.walkMeters, lang), kiosk: kioskText(lang, "name", kiosk.name) })}
                </>
              )}
            </p>
          </div>
        </div>

        <AskGuide
          placeId={place.id}
          placeName={place.name}
          suggestions={[
            { k: "sg_open_now" },
            { k: "sg_walk_there" },
            { k: "sg_ticket_here" },
            { k: "sg_story_of", place: placeRef },
            { k: "sg_nearby_here" },
          ]}
          intro={
            <>
              <GuideBubble intro={placeText(lang, place.id, "intro", place.guideIntro)} story={placeText(lang, place.id, "detail", place.detail)} />

              <Bubble role="assistant" avatar={false} wide>
                <p className="mb-2.5">{tr("quick_facts")}</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-primary-soft/60 p-3">
                  <Fact icon={<IconClock />} label={tr("fact_hours")} value={hours} />
                  <Fact
                    icon={<IconWalk />}
                    label={tr("fact_walk")}
                    value={place.walkSeconds != null ? tr("one_way", { dur: fmtDuration(place.walkSeconds, lang) }) : "—"}
                  />
                  <Fact icon={<IconStar />} label={tr("fact_time")} value={tr("about_min", { n: place.visitMin })} />
                  <Fact icon={<IconBars />} label={tr("fact_diff")} value={difficultyLabel(lang, place.difficulty)} />
                </dl>
              </Bubble>

              {highlights.length > 0 && (
                <Bubble role="assistant" avatar={false}>
                  <p className="font-bold">{tr("dont_miss")}</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2.5 text-[15px]">
                        <span className="mt-[7px] size-2.5 shrink-0 rounded-full border-2 border-primary" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </Bubble>
              )}

              <Bubble role="assistant" avatar={false}>
                <p>
                  <span className="font-bold">{tr("best_time")}</span>
                  {placeText(lang, place.id, "bestTime", place.bestTime)}
                </p>
                <FeeNote fee={place.fee} />
              </Bubble>

              <Bubble role="assistant" avatar={false}>
                <p>{tr("want_go")}</p>
                <Link href={`/directions/${place.id}`} className="btn-primary mt-2.5 text-[16px]">
                  <IconSend size={19} /> {tr("get_directions")}
                </Link>
              </Bubble>
            </>
          }
        />
      </section>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-primary-ink">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[13px] font-bold text-ink">{label}</dt>
        <dd className="text-[13px] leading-snug text-muted">{value}</dd>
      </div>
    </div>
  );
}

function FeeNote({ fee }: { fee: Fee | null }) {
  const lang = useLang();
  const tr = useT();
  if (!fee) return null;
  let text = lang === "en" ? (fee.notes ?? "") : "";
  if (fee.indian_online_approx != null) {
    text = tr("fee_asi", { ind: fee.indian_online_approx, for: fee.foreign_online_approx ?? "" });
  } else if (fee.status === "generally_free_public_area") {
    text = tr("fee_free");
  }
  return (
    <p className="mt-2 flex items-start gap-2.5 text-[14px] leading-relaxed text-muted">
      <IconTicket size={18} className="mt-0.5 shrink-0 text-primary-ink" />
      <span>
        <span className="font-bold text-ink">{tr("entry")}</span>
        {text} <span className="text-faint">{tr("fee_change")}</span>
      </span>
    </p>
  );
}
