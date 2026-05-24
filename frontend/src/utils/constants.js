export const VASUDEV_LAUNCH_DATE = new Date("2026-05-22");
export const LAUNCH_DATE_FORMATTED = "May 22, 2026";

export const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export const DARK_MAP_TILES =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
export const LIGHT_MAP_TILES =
  "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
export const SATELLITE_MAP_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export const CATEGORIES = [
  { id: "all", label: "All", emoji: "🌐" },
  { id: "politics", label: "Politics", emoji: "🏛️" },
  { id: "conflict", label: "Conflict", emoji: "⚠️" },
  { id: "disaster", label: "Disasters", emoji: "🌋" },
  { id: "economy", label: "Economy", emoji: "📈" },
  { id: "science", label: "Science", emoji: "🔬" },
  { id: "sports", label: "Sports", emoji: "⚽" },
  { id: "culture", label: "Culture", emoji: "🎭" },
  { id: "good_news", label: "Good News", emoji: "🌱" },
];
