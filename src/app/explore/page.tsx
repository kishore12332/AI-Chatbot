import type { Metadata } from "next";
import BackLink from "@/components/kiosk/BackLink";
import ExploreGrid from "@/components/kiosk/ExploreGrid";
import { getPlaceCards } from "@/lib/kiosk/data";

export const metadata: Metadata = { title: "Explore Hidden Spots · Mahabalipuram Guide" };

/** Screen 2 — Explore Hidden Spots: photo cards with filter pills and search. */
export default async function ExplorePage() {
  const places = await getPlaceCards();
  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-6">
      <ExploreGrid places={places} back={<BackLink href="/" label="back" />} />
    </main>
  );
}
