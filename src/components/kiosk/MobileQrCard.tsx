"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/i18n/LanguageProvider";
import { IconClose } from "./icons";

/**
 * Compact "Scan on mobile" QR code card shown on the Home screen.
 * Automatically encodes the live Cloudflare HTTPS URL (from /api/mobile-url)
 * or the current public HTTPS origin so visitors can open the full guide on their phone.
 * Tapping/clicking opens a large easy-to-scan QR modal.
 */
export default function MobileQrCard() {
  const tr = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [qrSmall, setQrSmall] = useState<string | null>(null);
  const [qrLarge, setQrLarge] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    const loadUrl = async () => {
      const host = window.location.hostname;
      if (host && host !== "localhost" && host !== "127.0.0.1" && host !== "::1") {
        if (alive) setUrl(window.location.origin);
        return;
      }
      try {
        const res = await fetch("/api/mobile-url", { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { url?: string };
        if (alive && j.url) setUrl(j.url);
      } catch {
        /* ignore */
      }
    };
    void loadUrl();
    const onFocus = () => void loadUrl();
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!url) return;
    let alive = true;
    QRCode.toDataURL(url, { width: 220, margin: 1, color: { dark: "#1d1a38", light: "#ffffff" } }).then(
      (data) => alive && setQrSmall(data),
      () => alive && setQrSmall(null),
    );
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#1d1a38", light: "#ffffff" } }).then(
      (data) => alive && setQrLarge(data),
      () => alive && setQrLarge(null),
    );
    return () => {
      alive = false;
    };
  }, [url]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  if (!qrSmall || !url) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label={tr("qr_mobile_title")}
        className="press glass-strong hidden shrink-0 items-center gap-3 rounded-[20px] px-3 py-2.5 text-left transition-colors hover:border-primary/40 sm:flex"
      >
        <span className="grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated QR data URL */}
          <img src={qrSmall} alt={tr("qr_mobile_title")} className="size-full object-contain" />
        </span>
        <span className="max-w-[132px]">
          <span className="block text-[13px] font-extrabold leading-tight text-ink">{tr("qr_mobile_title")}</span>
          <span className="mt-0.5 block text-[11.5px] font-medium leading-snug text-muted">{tr("qr_mobile_sub")}</span>
        </span>
      </button>

      {expanded &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tr("qr_mobile_title")}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#1d1a38]/35 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setExpanded(false)}
          >
            <div
              className="rise w-full max-w-sm rounded-t-[28px] bg-white p-6 text-center shadow-2xl sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label={tr("close")}
                  className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary-ink"
                >
                  <IconClose />
                </button>
              </div>
              <h2 className="-mt-4 text-xl font-extrabold text-ink">{tr("qr_mobile_title")}</h2>
              <p className="mx-auto mt-1.5 max-w-xs text-[14px] text-muted">{tr("qr_mobile_modal_sub")}</p>
              <div className="mx-auto mt-5 grid size-60 place-items-center rounded-3xl border-[1.5px] border-line bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- generated QR data URL */}
                <img src={qrLarge ?? qrSmall} alt={tr("qr_mobile_title")} className="size-full object-contain" />
              </div>
              <p className="mt-4 truncate rounded-full bg-primary-soft/60 px-3 py-1.5 text-[12px] font-semibold text-primary-ink">
                {url}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
