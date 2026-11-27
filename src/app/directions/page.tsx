import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PlaceTx, Tx } from "@/components/i18n/LanguageProvider";
import BackLink from "@/components/kiosk/BackLink";
import { DistanceTx, DurationTx, KioskRoutesTx } from "@/components/i18n/Units";
import { IconChevronRight, IconPin, IconWalk } from "@/components/kiosk/icons";
import { getKiosk, getPlaceCards } from "@/lib/kiosk/data";

export const metadata: Metadata = { title: "Get Directions · Mahabalipuram Guide" };

/** "Get Directions" from Home: pick a destination, nearest first. */
export default async function DirectionsIndex() {
  const [places, kiosk] = await Promise.all([getPlaceCards(), getKiosk()]);
  return (
    <main className="mx-auto w-full max-w-[900px] px-4 pb-10 pt-4 sm:px-6 lg:pt-6">
      <BackLink href="/" label="back" />
      <h1 className="mt-5 flex items-center gap-3 text-[28px] font-extrabold tracking-tight sm:text-[34px]">
        <IconPin size={32} className="text-primary" strokeWidth={2.4} /> <Tx k="where_go" />
      </h1>
      <p className="mt-1 text-muted">
        <KioskRoutesTx fallback={kiosk.fullName} />
      </p>

      <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3">
        {places.map((p, i) => (
          <li key={p.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
            <Link href={`/directions/${p.id}`} className="glass-strong press flex items-center gap-4 rounded-[20px] p-2.5 pr-4 hover:border-primary/40">
              <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-[14px] bg-line sm:h-20 sm:w-32">
                {p.image && <Image src={p.image} alt="" fill sizes="128px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-extrabold">
                  <PlaceTx id={p.id} field="name" fallback={p.name} />
                </span>
                <span className="text-[13px] font-semibold text-primary-ink">
                  <Tx k={`f_${p.group}`} />
                </span>
              </span>
              {p.walkMeters != null && p.walkSeconds != null && (
                <span className="text-right">
                  <span className="flex items-center justify-end gap-1 text-[15px] font-bold">
                    <IconWalk size={17} /> <DurationTx s={p.walkSeconds} />
                  </span>
                  <span className="text-[13px] text-muted">
                    <DistanceTx m={p.walkMeters} />
                  </span>
                </span>
              )}
              <IconChevronRight className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
