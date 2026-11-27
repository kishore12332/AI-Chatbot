"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useLang, useT } from "@/components/i18n/LanguageProvider";
import { fmtDistance, fmtDuration, kioskText, localizeStep, placeText } from "@/lib/i18n";
import { googleMapsUrl, walkDifficulty } from "@/lib/kiosk/format";
import type { Kiosk, KioskRoute, TravelMode } from "@/lib/kiosk/types";
import { IconCar, IconPin, IconSend, IconWalk } from "./icons";
import NavigateSheet from "./NavigateSheet";

// MapLibre needs the browser (WebGL), so the map loads only on the client.
const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse rounded-[20px] bg-[#dfe9d6]" />,
});

type Props = {
  place: { id: string; name: string; lat: number; lng: number };
  kiosk: Kiosk;
  routes: KioskRoute[];
};

export default function DirectionsView({ place, kiosk, routes }: Props) {
  const lang = useLang();
  const tr = useT();
  const name = placeText(lang, place.id, "name", place.name);
  const kioskName = kioskText(lang, "name", kiosk.name);
  const walk = routes.find((r) => r.mode === "walking");
  // Long walks (> 3 km, e.g. Tiger Cave) default to auto/car.
  const [mode, setMode] = useState<TravelMode>(walk && walk.distance <= 3000 ? "walking" : routes[routes.length - 1].mode);
  const [sheet, setSheet] = useState(false);
  const route = routes.find((r) => r.mode === mode) ?? routes[0];
  const diff = walkDifficulty(route.distance);
  const badge =
    route.mode === "driving"
      ? { label: tr("by_auto"), cls: "bg-primary-soft text-primary-ink" }
      : diff.tone === "easy"
        ? { label: tr("diff_Easy"), cls: "bg-[var(--green-soft)] text-[var(--green)]" }
        : { label: tr(diff.tone === "moderate" ? "diff_Moderate" : "diff_long"), cls: "bg-[var(--amber-soft)] text-[var(--amber)]" };

  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(380px,460px)_minmax(0,1fr)] lg:gap-6">
      <section className="glass rise rounded-[26px] p-5 sm:p-6">
        <h1 className="flex items-start gap-3 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[30px]">
          <IconPin size={30} className="mt-0.5 shrink-0 text-primary" strokeWidth={2.4} />
          {tr("directions_to", { name })}
        </h1>

        {routes.length > 1 && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-primary-soft p-1" role="tablist" aria-label={tr("travel_mode")}>
            {routes.map((r) => (
              <button
                key={r.mode}
                role="tab"
                aria-selected={r.mode === mode}
                onClick={() => setMode(r.mode)}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-[15px] font-bold transition-colors ${
                  r.mode === mode ? "bg-white text-primary-ink shadow-sm" : "text-muted"
                }`}
              >
                {r.mode === "walking" ? <IconWalk size={19} /> : <IconCar size={19} />}
                {r.mode === "walking" ? tr("walk") : tr("auto_car")}
              </button>
            ))}
          </div>
        )}

        {/* Summary */}
        <div className="mt-4 flex items-center gap-4 rounded-2xl border-[1.5px] border-white bg-white/80 px-4 py-3.5 shadow-[var(--shadow-sm)]">
          <span className="text-primary-ink">{route.mode === "walking" ? <IconWalk size={30} /> : <IconCar size={30} />}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-extrabold">{route.mode === "walking" ? tr("walk") : tr("drive")}</p>
            <p className="text-[15px] text-muted">
              {fmtDistance(route.distance, lang)} (≈ {fmtDuration(route.duration, lang)})
            </p>
          </div>
          <span className={`rounded-lg px-2.5 py-1 text-[13px] font-bold ${badge.cls}`}>{badge.label}</span>
        </div>

        {route.mode === "walking" && route.distance > 3000 && (
          <p className="mt-3 rounded-xl bg-[var(--amber-soft)] px-3.5 py-2.5 text-[13px] text-[var(--amber)]">
            {tr("long_walk_note")}
          </p>
        )}

        {/* Steps timeline */}
        <ol className="relative mt-5 space-y-0.5" aria-label={tr("steps_label")}>
          <span aria-hidden className="absolute bottom-4 left-[11px] top-4 w-0.5 bg-gradient-to-b from-primary to-primary/30" />
          {route.steps.map((s, i) => {
            const first = i === 0;
            const last = i === route.steps.length - 1;
            return (
              <li key={i} className="relative flex items-start gap-4 py-2">
                <span
                  className={`relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-[3px] ${
                    first || last ? "border-primary bg-primary" : "border-primary bg-white"
                  }`}
                >
                  {(first || last) && <span className="size-2 rounded-full bg-white" />}
                </span>
                <span className="text-[15px] leading-snug text-ink">
                  {localizeStep(s.text, lang, { kiosk: kioskName, place: name })}
                  {last && " 🎉"}
                  {!last && s.distance > 0 && <span className="text-muted"> ({fmtDistance(s.distance, lang)})</span>}
                </span>
              </li>
            );
          })}
        </ol>

        <button onClick={() => setSheet(true)} className="btn-primary mt-5 w-full text-[17px]">
          <IconSend size={20} /> {tr("start_nav")}
        </button>
        <p className="mt-3 text-center text-[11px] text-faint">
          {route.provider === "osrm_openstreetmap"
            ? tr("route_osrm")
            : tr("route_est")}
        </p>
      </section>

      <section className="glass rise relative min-h-[360px] overflow-hidden rounded-[26px] p-2.5 [animation-delay:60ms] sm:min-h-[460px] lg:min-h-[640px]">
        <div className="absolute inset-2.5">
          <RouteMap
            route={route}
            kiosk={kiosk}
            place={place}
            labels={{ here: tr("you_are_here"), kiosk: kioskName, place: name, zoomIn: tr("zoom_in"), zoomOut: tr("zoom_out") }}
          />
        </div>
      </section>

      {sheet && (
        <NavigateSheet
          placeName={name}
          url={googleMapsUrl(place.lat, place.lng, mode, { lat: kiosk.lat, lng: kiosk.lng })}
          onClose={() => setSheet(false)}
        />
      )}
    </div>
  );
}
