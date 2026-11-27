// Shapes shared between the server data loader and the client screens.

export type FilterGroup = "temples" | "caves" | "rock_art" | "views";

export const FILTERS: { key: FilterGroup; label: string }[] = [
  { key: "temples", label: "Temples" },
  { key: "caves", label: "Cave Temples" },
  { key: "rock_art", label: "Rock Art" },
  { key: "views", label: "Views & Beach" },
];

export const filterLabel = (g: FilterGroup) => FILTERS.find((f) => f.key === g)?.label ?? g;

export type PlaceImage = {
  src: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  sourceUrl: string;
};

export type Hours = { open: string; close: string; notes?: string };

export type Fee = {
  status: string;
  currency?: string;
  children_under_15?: string;
  indian_online_approx?: number;
  foreign_online_approx?: number;
  notes?: string;
};

export type TravelMode = "walking" | "driving";

export type RouteStep = { text: string; distance: number };

export type KioskRoute = {
  mode: TravelMode;
  distance: number; // meters
  duration: number; // seconds
  geometry: [number, number][]; // [lng, lat]
  steps: RouteStep[];
  provider: string;
};

export type PlaceCard = {
  id: string;
  name: string;
  short: string;
  group: FilterGroup;
  image: string | null;
  walkMeters: number | null;
  walkSeconds: number | null;
  visitMin: number;
};

export type PlaceDetail = PlaceCard & {
  category: string;
  detail: string;
  lat: number;
  lng: number;
  hours: Hours | null;
  fee: Fee | null;
  difficulty: string;
  highlights: string[];
  guideIntro: string;
  bestTime: string;
  images: PlaceImage[];
};

export type Kiosk = { id: string; name: string; fullName: string; lat: number; lng: number };

export type AgendaEvent = {
  id: string;
  title: string;
  timeRule: string;
  days: string;
  icon: string;
  placeId: string | null;
  description: string;
  startDate: string | null;
  endDate: string | null;
};
