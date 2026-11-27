export const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);

export const fmtDuration = (s: number) => {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

export const fmtHour = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (h === 0 && m === 0) return "12:00 AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** Effort of the walk itself, from the real route length. */
export function walkDifficulty(meters: number): { label: string; tone: "easy" | "moderate" | "long" } {
  if (meters <= 1200) return { label: "Easy", tone: "easy" };
  if (meters <= 3000) return { label: "Moderate", tone: "moderate" };
  return { label: "Long walk", tone: "long" };
}

export const googleMapsUrl = (lat: number, lng: number, mode: "walking" | "driving", from?: { lat: number; lng: number }) =>
  `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from.lat},${from.lng}` : ""}&destination=${lat},${lng}&travelmode=${mode}`;
