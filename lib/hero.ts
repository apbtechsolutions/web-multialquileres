import { heroBanner } from "@/data/hero";

export type HeroMedia = {
  type: "image" | "video" | "animated";
  src: string;
  poster?: string;
};

export function heroMedia(): HeroMedia {
  const raw = (process.env.NEXT_PUBLIC_HERO_TYPE || heroBanner.type || "image").toLowerCase();
  const type = raw === "video" || raw === "animated" ? raw : "image";
  const src = (process.env.NEXT_PUBLIC_HERO_SRC || heroBanner.src || "").trim();
  const poster = (process.env.NEXT_PUBLIC_HERO_POSTER || heroBanner.poster || "").trim();
  return { type, src, poster: poster || undefined };
}
