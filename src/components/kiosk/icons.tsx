import type { SVGProps } from "react";

// One small line-icon set (24×24, 2px stroke) so every screen looks consistent.

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = ({ size = 22, ...p }: P) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const IconArrowLeft = (p: P) => (
  <svg {...base(p)}><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
);
export const IconArrowRight = (p: P) => (
  <svg {...base(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconChevronRight = (p: P) => (
  <svg {...base(p)}><path d="M9 6l6 6-6 6" /></svg>
);
export const IconCalendar = (p: P) => (
  <svg {...base(p)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2" /></svg>
);
export const IconBinoculars = (p: P) => (
  <svg {...base(p)}><circle cx="6.5" cy="15.5" r="3.5" /><circle cx="17.5" cy="15.5" r="3.5" /><path d="M10 15.5h4M4 13l2-7h3l1 6M20 13l-2-7h-3l-1 6" /></svg>
);
export const IconPin = (p: P) => (
  <svg {...base(p)}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
export const IconSearch = (p: P) => (
  <svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const IconClose = (p: P) => (
  <svg {...base(p)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IconClock = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const IconWalk = (p: P) => (
  <svg {...base(p)}><circle cx="13" cy="4" r="2" /><path d="M10 21l2.5-6-2.5-2 1-5 4 3 3 1M9.5 9L7 12M12.5 15l2.5 6" /></svg>
);
export const IconCar = (p: P) => (
  <svg {...base(p)}><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM5 11h14" /><circle cx="7.5" cy="16" r="0.5" /><circle cx="16.5" cy="16" r="0.5" /></svg>
);
export const IconBars = (p: P) => (
  <svg {...base(p)}><path d="M6 20v-5M12 20V9M18 20V4" /></svg>
);
export const IconStar = (p: P) => (
  <svg {...base(p)}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
);
export const IconSpeaker = (p: P) => (
  <svg {...base(p)}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>
);
export const IconStop = (p: P) => (
  <svg {...base(p)}><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
);
export const IconSend = (p: P) => (
  <svg {...base(p)}><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" /></svg>
);
export const IconPlus = (p: P) => (
  <svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconMinus = (p: P) => (
  <svg {...base(p)}><path d="M5 12h14" /></svg>
);
export const IconList = (p: P) => (
  <svg {...base(p)}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></svg>
);
export const IconQr = (p: P) => (
  <svg {...base(p)}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4h-4" /></svg>
);
export const IconTicket = (p: P) => (
  <svg {...base(p)}><path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3z" /><path d="M14 6v12" strokeDasharray="2 2" /></svg>
);
export const IconInfo = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></svg>
);
export const IconTrash = (p: P) => (
  <svg {...base(p)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const IconCheck = (p: P) => (
  <svg {...base(p)}><path d="M5 12.5l4.5 4.5L19 7" /></svg>
);

// ---- Agenda event icons (coloured) -------------------------------------

const EVENT_COLORS: Record<string, string> = {
  sunrise: "#f08a24",
  sunset: "#e0592a",
  gate: "#6c47ff",
  chisel: "#8a6a3c",
  food: "#2c8a45",
  camera: "#d0408a",
  music: "#6c47ff",
  lighthouse: "#c2334d",
  walk: "#2c8a45",
  info: "#5d5878",
};

export function EventIcon({ name, size = 22 }: { name: string; size?: number }) {
  const color = EVENT_COLORS[name] ?? "#6c47ff";
  const p = base({ size, stroke: color });
  switch (name) {
    case "sunrise":
      return <svg {...p}><path d="M17 18a5 5 0 0 0-10 0M12 2v6M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4" /></svg>;
    case "sunset":
      return <svg {...p}><path d="M17 18a5 5 0 0 0-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4" /></svg>;
    case "gate":
      return <svg {...p}><path d="M3 21h18M5 21V10M19 21V10M3 10l9-6 9 6M9 21v-6h6v6" /></svg>;
    case "chisel":
      return <svg {...p}><path d="M14 4l6 6-9 9H5v-6z" /><path d="M11 7l6 6" /></svg>;
    case "food":
      return <svg {...p}><path d="M4 11h16a8 8 0 0 1-16 0zM12 3v4M8 5v2M16 5v2" /></svg>;
    case "camera":
      return <svg {...p}><path d="M4 7h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
    case "music":
      return <svg {...p}><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>;
    case "lighthouse":
      return <svg {...p}><path d="M9 22l1-12h4l1 12M8 22h8M10 10V7h4v3M12 7V4M5 5l3 1M19 5l-3 1" /></svg>;
    case "walk":
      return <IconWalk size={size} stroke={color} />;
    default:
      return <IconInfo size={size} stroke={color} />;
  }
}

// ---- Weather (Open-Meteo WMO codes) ------------------------------------

export function WeatherIcon({ code, size = 26 }: { code: number; size?: number }) {
  const sun = <><circle cx="9" cy="9" r="3.5" fill="#FFC53D" stroke="none" /><path d="M9 2.5v1.5M2.5 9H4M4.4 4.4l1 1M13.6 4.4l-1 1" stroke="#FFC53D" /></>;
  const cloud = <path d="M8 19h9a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 8 19z" fill="#fff" stroke="#c9c3e6" />;
  const p = base({ size, strokeWidth: 1.6 });
  if (code === 0) return <svg {...p}><circle cx="12" cy="12" r="5" fill="#FFC53D" stroke="none" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="#FFC53D" /></svg>;
  if (code <= 3) return <svg {...p}>{sun}{cloud}</svg>;
  if (code >= 51) return <svg {...p}>{cloud}<path d="M9 21l-1 2M13 21l-1 2M17 21l-1 2" stroke="#6c9cff" /></svg>;
  return <svg {...p}>{cloud}</svg>;
}
export const IconMic = (p: P) => (
  <svg {...base(p)}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
);
export const IconSparkle = (p: P) => (
  <svg {...base(p)}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" /></svg>
);
export const IconChat = (p: P) => (
  <svg {...base(p)}><path d="M4 5h16v11H9l-5 4z" /><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" /></svg>
);
export const IconRefresh = (p: P) => (
  <svg {...base(p)}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
);
