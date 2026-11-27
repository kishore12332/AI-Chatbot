import Link from "next/link";
import { Tx } from "@/components/i18n/LanguageProvider";
import { IconBinoculars } from "@/components/kiosk/icons";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="glass rounded-[28px] p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
        <img src="/guide/guide-avatar.webp" alt="" className="object-cover mx-auto size-28 rounded-full border-4 border-white bg-primary-soft" />
        <h1 className="mt-4 text-2xl font-extrabold">
          <Tx k="nf_title" />
        </h1>
        <p className="mt-1 text-muted">
          <Tx k="nf_sub" />
        </p>
        <Link href="/explore" className="btn-primary mt-5">
          <IconBinoculars size={20} /> <Tx k="card_explore" />
        </Link>
      </div>
    </main>
  );
}
