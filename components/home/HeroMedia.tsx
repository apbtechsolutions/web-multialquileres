import type { HeroMedia as HeroMediaType } from "@/lib/hero";

export function HeroMedia({ media }: { media: HeroMediaType }) {
  if (!media.src) return <div className="absolute inset-0 bg-brand-dark" />;
  if (media.type === "video") {
    return (
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster={media.poster}
      >
        <source src={media.src} />
      </video>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={media.src} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
  );
}
