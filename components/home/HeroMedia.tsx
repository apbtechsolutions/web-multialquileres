"use client";

import { useEffect, useRef } from "react";
import type { HeroMedia as HeroMediaType } from "@/lib/hero";

export function HeroMedia({ media }: { media: HeroMediaType }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || media.type !== "video") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (motion.matches) video.pause();
      else void video.play().catch(() => undefined);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, [media.src, media.type]);

  if (!media.src) return <div className="absolute inset-0 bg-brand-dark" />;
  if (media.type === "video") {
    return (
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={media.poster}
        aria-hidden="true"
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
