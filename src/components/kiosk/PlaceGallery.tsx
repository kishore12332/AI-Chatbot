"use client";

import Image from "next/image";
import { useState } from "react";
import { useT } from "@/components/i18n/LanguageProvider";
import type { PlaceImage } from "@/lib/kiosk/types";

/** Big photo with tappable thumbnails, plus the photo credit (required by the licences). */
export default function PlaceGallery({ images, name }: { images: PlaceImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const tr = useT();
  const img = images[active];

  return (
    <section className="glass rise flex flex-col overflow-hidden rounded-[26px] p-2.5" aria-label={tr("photos_of", { name })}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-line lg:aspect-auto lg:min-h-[520px] lg:flex-1">
        {img && (
          <Image
            key={img.src}
            src={img.src}
            alt={`${name} — ${img.title}`}
            fill
            priority
            sizes="(min-width: 1024px) 620px, 100vw"
            className="rise object-cover"
          />
        )}
        {images.length > 1 && (
          <div className="absolute inset-x-3 bottom-3 flex gap-2.5 sm:inset-x-4 sm:bottom-4">
            {images.map((im, i) => (
              <button
                key={im.src}
                onClick={() => setActive(i)}
                className={`press relative aspect-[4/3] w-1/4 max-w-[140px] overflow-hidden rounded-xl border-[3px] shadow-lg transition ${
                  i === active ? "border-white" : "border-white/50 opacity-80 hover:opacity-100"
                }`}
                aria-label={tr("show_photo", { n: i + 1 })}
                aria-current={i === active}
              >
                <Image src={im.src} alt="" fill sizes="140px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      {img && (
        <p className="truncate px-2 pb-0.5 pt-2 text-[11px] text-faint">
          {tr("photo")}{" "}
          <a href={img.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-dotted">
            {img.author}
          </a>{" "}
          · {img.license} · Wikimedia Commons
        </p>
      )}
    </section>
  );
}
