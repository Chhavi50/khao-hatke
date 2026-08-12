"use client";

import { useState } from "react";
import Image from "next/image";

export function RestaurantGallery({ images, name }: { images: string[]; name: string }) {
  const gallery = images.length > 0 ? images : ["/placeholder-restaurant.svg"];
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="relative h-64 w-full overflow-hidden rounded-2xl sm:h-96">
        <Image
          src={gallery[active]}
          alt={name}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 900px"
          className="object-cover"
        />
      </div>
      {gallery.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {gallery.map((src, i) => (
            <button
              key={src + i}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                i === active ? "border-chili" : "border-transparent"
              }`}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
