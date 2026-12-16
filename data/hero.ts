/**
 * Banner del inicio.
 * type: "image" (foto), "video" (mp4/webm en bucle) o "animated" (gif o webp animado).
 * src: archivo en public/hero/ o una URL https.
 * EasyPanel puede reemplazarlo con NEXT_PUBLIC_HERO_TYPE, NEXT_PUBLIC_HERO_SRC y NEXT_PUBLIC_HERO_POSTER.
 */
export const heroBanner = {
  type: "image" as "image" | "video" | "animated",
  src: "https://rently.blob.core.windows.net/pagebuilder/multialquileres/vehiculos2_xl.webp",
  poster: "",
};
