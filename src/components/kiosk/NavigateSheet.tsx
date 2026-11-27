"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/LanguageProvider";
import { IconClose, IconSend } from "./icons";

/**
 * "Start Navigation": a kiosk can't walk with you, so we hand the route to the
 * visitor's phone. Scan the QR code (opens Google Maps turn-by-turn), or, when
 * already on a phone, tap the button.
 */
export default function NavigateSheet({ placeName, url, onClose }: { placeName: string; url: string; onClose: () => void }) {
  const [qr, setQr] = useState<string | null>(null);
  const tr = useT();

  useEffect(() => {
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#1d1a38", light: "#ffffff" } }).then(setQr, () => setQr(null));
  }, [url]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nav-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1d1a38]/35 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div className="rise w-full max-w-md rounded-t-[28px] bg-white p-6 text-center shadow-2xl sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end">
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary-ink" aria-label={tr("close")}>
            <IconClose />
          </button>
        </div>
        <h2 id="nav-title" className="-mt-4 text-xl font-extrabold">
          {tr("take_route")}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xs text-[15px] text-muted">{tr("scan_text", { name: placeName })}</p>
        <div className="mx-auto mt-5 grid size-56 place-items-center rounded-3xl border-[1.5px] border-line bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
          {qr ? <img src={qr} alt={tr("qr_alt", { name: placeName })} className="size-full" /> : <span className="size-full animate-pulse rounded-2xl bg-line" />}
        </div>
        <a href={url} target="_blank" rel="noreferrer" className="btn-primary mt-5 w-full text-[16px]">
          <IconSend size={19} /> {tr("open_gmaps")}
        </a>
        <p className="mt-3 text-[12px] text-faint">{tr("new_tab")}</p>
      </div>
    </div>
  );
}
