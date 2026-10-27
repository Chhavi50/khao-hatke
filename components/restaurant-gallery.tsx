"use client";

import { useState } from "react";
import Image from "next/image";

export function RestaurantGallery({ images, name }: { images: string[]; name: string }) {
  const gallery = Array.isArray(images) && images.length > 0 ? images : ["/placeholder-restaurant.svg"];
  const [active, setActive] = useState(0);
  const currentImage = gallery[active] || gallery[0] || "/placeholder-restaurant.svg";

  return (
    <div>
      <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-white/10 shadow-2xl sm:h-[420px]">
        <Image
          src={currentImage}
          alt={name}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 1100px"
          className="object-cover transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
      </div>
      {gallery.length > 1 && (
        <div className="mt-3.5 flex gap-2.5 overflow-x-auto pb-1">
          {gallery.map((src, i) => (
            <button
              key={src + i}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                i === active
                  ? "border-chili shadow-glow-orange scale-105"
                  : "border-white/10 opacity-60 hover:opacity-100 hover:border-white/30"
              }`}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
