import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "@/components/kiosk/BackLink";
import DirectionsView from "@/components/kiosk/DirectionsView";
import { getKiosk, getPlace, getPlaceIds, getRoutes } from "@/lib/kiosk/data";

export async function generateStaticParams() {
  return (await getPlaceIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/directions/[id]">): Promise<Metadata> {
  const place = await getPlace((await params).id);
  return { title: place ? `Directions to ${place.name} · Mahabalipuram Guide` : "Directions" };
}

/** Screen 4 — Directions & Navigation from the kiosk to the chosen place. */
export default async function DirectionsPage({ params }: PageProps<"/directions/[id]">) {
  const { id } = await params;
  const [place, routes, kiosk] = await Promise.all([getPlace(id), getRoutes(id), getKiosk()]);
  if (!place || routes.length === 0) notFound();

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-6">
      <BackLink href={`/place/${place.id}`} label="back_details" />
      <DirectionsView
        place={{ id: place.id, name: place.name, lat: place.lat, lng: place.lng }}
        kiosk={kiosk}
        routes={routes}
      />
    </main>
  );
}
