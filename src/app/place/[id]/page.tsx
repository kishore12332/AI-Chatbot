import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "@/components/kiosk/BackLink";
import PlaceView from "@/components/kiosk/PlaceView";
import { getKiosk, getPlace, getPlaceIds } from "@/lib/kiosk/data";

export async function generateStaticParams() {
  return (await getPlaceIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/place/[id]">): Promise<Metadata> {
  const place = await getPlace((await params).id);
  return { title: place ? `${place.name} · Mahabalipuram Guide` : "Place not found" };
}

/** Screen 3 — Place Details, told by the guide as a chat the visitor can continue. */
export default async function PlacePage({ params }: PageProps<"/place/[id]">) {
  const { id } = await params;
  const [place, kiosk] = await Promise.all([getPlace(id), getKiosk()]);
  if (!place) notFound();

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-6">
      <BackLink href="/explore" label="back_spots" />
      <PlaceView place={place} kiosk={kiosk} />
    </main>
  );
}
