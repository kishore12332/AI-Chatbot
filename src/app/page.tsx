import Link from "next/link";
import type { ReactNode } from "react";
import AgendaCard from "@/components/kiosk/AgendaCard";
import { Tx } from "@/components/i18n/LanguageProvider";
import { HelloTx } from "@/components/i18n/Units";
import AskGuide, { AskGuideButton } from "@/components/kiosk/AskGuide";
import MobileQrCard from "@/components/kiosk/MobileQrCard";
import TopBar, { Clock } from "@/components/kiosk/TopBar";
import { IconBinoculars, IconChat, IconChevronRight, IconPin } from "@/components/kiosk/icons";
import { getEvents, getPlaceIds } from "@/lib/kiosk/data";
import type { MsgKey } from "@/lib/i18n";

/**
 * Screen 1 — Home / Event Agenda
 * Greeting from the guide, today's agenda (calculated automatically),
 * the main options, and the "Ask AI Guide" chat (bar at the bottom + card).
 */
export default async function Home() {
  const [events, placeIds] = await Promise.all([getEvents(), getPlaceIds()]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1240px] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-10 lg:pb-0 lg:pt-6 portrait:lg:pb-8">
      <TopBar />

      <div className="relative mt-4 grid flex-1 grid-cols-[minmax(0,1fr)] items-start gap-6 portrait:items-stretch lg:mt-2 lg:grid-cols-[minmax(290px,400px)_minmax(0,1fr)] lg:items-end lg:gap-10 portrait:lg:grid-cols-[minmax(0,1fr)] portrait:lg:items-stretch">
        {/* Guide character — large on desktop/kiosk; pinned flush to the bottom of the viewport across all languages */}
        <div className="rise relative hidden lg:sticky lg:top-[5rem] lg:block lg:h-[calc(100dvh-5rem)] lg:min-h-[460px] lg:self-start portrait:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
          <img
            src="/guide/guide.webp"
            alt="Mithra"
            width={1005}
            height={1100}
            className="pointer-events-none absolute bottom-0 left-0 h-[min(700px,100%)] w-[calc(100%+2.5rem)] max-w-none select-none object-contain object-bottom drop-shadow-[0_24px_30px_rgba(60,40,140,0.25)]"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-5 portrait:h-full portrait:justify-between portrait:gap-6 portrait:py-2 lg:gap-7 lg:self-center lg:pb-8 lg:pt-6 portrait:lg:self-stretch portrait:lg:py-2">
          {/* Greeting */}
          <section className="rise flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="home-title text-[34px] font-extrabold leading-tight tracking-tight [text-wrap:balance] sm:text-[42px] lg:text-[44px] xl:text-[50px]">
                <HelloTx />
              </h1>
              <p className="home-intro mt-2 max-w-[560px] text-[15px] leading-relaxed text-muted sm:text-[17px]">
                <Tx k="home_intro" />
              </p>
              <p className="mt-3 md:hidden">
                <Clock />
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- static illustration */}
            <img
              src="/guide/guide-avatar.webp"
              alt=""
              className="object-cover size-24 shrink-0 rounded-full border-4 border-white bg-primary-soft shadow-[var(--shadow-sm)] sm:size-28 lg:hidden portrait:block"
            />
            <MobileQrCard />
          </section>

          <div className="rise grid grid-cols-[minmax(0,1fr)] gap-4 [animation-delay:80ms] md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-5 portrait:flex-1 portrait:grid-cols-[minmax(0,1fr)] portrait:gap-5">
            <AgendaCard events={events} />

            <nav className="flex flex-col gap-3 md:gap-4">
              <ActionCard href="/explore" icon={<IconBinoculars size={30} />} title="card_explore" sub="card_explore_sub" n={placeIds.length} featured />
              <AskGuideButton className={`${cardCls} glass-strong w-full text-left hover:border-primary/40`}>
                <CardBody icon={<IconChat size={30} />} title="card_ask" sub="card_ask_sub" />
              </AskGuideButton>
              <ActionCard href="/directions" icon={<IconPin size={30} />} title="card_dir" sub="card_dir_sub" />
            </nav>
          </div>

          <div className="rise [animation-delay:140ms]">
            <AskGuide suggestions={HOME_SUGGESTIONS} />
          </div>
        </div>
      </div>
    </main>
  );
}

const HOME_SUGGESTIONS = [{ k: "sg_today" }, { k: "sg_hidden" }, { k: "sg_plan2" }, { k: "sg_pallavas" }, { k: "sg_lunch" }] as const;

const cardCls = "press group flex flex-1 items-center gap-4 rounded-[22px] px-5 py-4 transition-colors md:py-5";

function CardBody({ icon, title, sub, n }: { icon: ReactNode; title: MsgKey; sub: MsgKey; n?: number }) {
  return (
    <>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="card-title flex items-center gap-2 text-[18px] font-extrabold leading-tight text-ink">
          <Tx k={title} />
        </span>
        <span className="card-sub mt-0.5 line-clamp-2 text-[13px] font-medium text-muted">
          <Tx k={sub} vars={n != null ? { n } : undefined} />
        </span>
      </span>
      <IconChevronRight className="shrink-0 text-ink transition-transform group-hover:translate-x-0.5" />
    </>
  );
}

function ActionCard({ href, icon, title, sub, n, featured }: { href: string; icon: ReactNode; title: MsgKey; sub: MsgKey; n?: number; featured?: boolean }) {
  return (
    <Link
      href={href}
      className={`${cardCls} ${
        featured ? "glass-strong outline-[3px] outline-offset-0 outline-primary/70 [outline-style:solid]" : "glass-strong hover:border-primary/40"
      }`}
    >
      <CardBody icon={icon} title={title} sub={sub} n={n} />
    </Link>
  );
}
