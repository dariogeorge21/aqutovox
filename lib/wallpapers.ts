export interface WallpaperItem {
  id: string;
  title: string;
  category: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  /** Dark muted background tone sampled from the wallpaper for continuous blending */
  toneHex: string;
}

/**
 * Only real wallpaper files present in this repository are included.
 * Replace with your live Supabase query once connected.
 */
export const WALLPAPERS: WallpaperItem[] = [
  {
    id: "adoration",
    title: "Adoration",
    category: "Sacred Light",
    src: "/images/explore/adoration_wallpaper.jpg",
    alt: "Antique gold monstrance lit by warm candlelight on candle-black background.",
    width: 1376,
    height: 768,
    fileSizeBytes: 424009,
    toneHex: "#120D0B",
  },
  {
    id: "eucharist",
    title: "Eucharist",
    category: "Sacred Light",
    src: "/images/explore/eucharist_wallpaper.jpg",
    alt: "Dark candlelit Catholic Eucharist chalice and sacred Host glowing in golden light.",
    width: 1344,
    height: 756,
    fileSizeBytes: 578239,
    toneHex: "#120D0B",
  },
  {
    id: "candlelit-chapel",
    title: "Candlelit Chapel",
    category: "Sanctuary",
    src: "/images/chapel_wallpaper.jpg",
    alt: "Quiet stone chapel interior illuminated by altar candles at night.",
    width: 1376,
    height: 768,
    fileSizeBytes: 721494,
    toneHex: "#19110D",
  },
];

export function getWallpaperById(id: string): WallpaperItem | undefined {
  return WALLPAPERS.find((w) => w.id === id);
}

export function getWallpaperCategories(items: WallpaperItem[]): string[] {
  return Array.from(new Set(items.map((w) => w.category)));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
