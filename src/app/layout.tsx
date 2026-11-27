import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Malayalam, Noto_Sans_Tamil, Noto_Sans_Telugu, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import IdleReset from "@/components/kiosk/IdleReset";
import { LANG_STORAGE_KEY } from "@/lib/i18n";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
// Indian scripts: each font only downloads when its letters appear on screen
const tamil = Noto_Sans_Tamil({ variable: "--font-ta", subsets: ["tamil"], preload: false, display: "swap" });
const telugu = Noto_Sans_Telugu({ variable: "--font-te", subsets: ["telugu"], preload: false, display: "swap" });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], preload: false, display: "swap" });
const malayalam = Noto_Sans_Malayalam({ variable: "--font-ml", subsets: ["malayalam"], preload: false, display: "swap" });
const bengali = Noto_Sans_Bengali({ variable: "--font-bn", subsets: ["bengali"], preload: false, display: "swap" });
const fontVars = [jakarta, tamil, telugu, devanagari, malayalam, bengali].map((f) => f.variable).join(" ");

/** Runs before the first paint: if a language other than English was chosen, hide the page until it is applied. */
const LANG_SCRIPT = `try{var l=localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)});if(l&&l!=="en"){var h=document.documentElement;h.classList.add("i18n-wait");h.dataset.lang=l;setTimeout(function(){h.classList.remove("i18n-wait")},2500)}}catch(e){}`;

export const metadata: Metadata = {
  title: "Mahabalipuram Tourism Guide",
  description:
    "Interactive tourist kiosk for Mahabalipuram: today's agenda, hidden spots, place guides and walking directions.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ece8fb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${fontVars} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <LanguageProvider>
        {/* Shared backdrop: a soft, blurred photo of the coast under a lavender wash */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <Image
            src="/places/place_shore_temple/2.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scale-110 object-cover blur-[10px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#f3f0ff99] via-[#ece8fbb3] to-[#e6e0fbd9]" />
        </div>
        {children}
        <Suspense>
          <IdleReset />
        </Suspense>
        </LanguageProvider>
      </body>
    </html>
  );
}
