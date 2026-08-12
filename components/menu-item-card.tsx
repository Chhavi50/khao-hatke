import Image from "next/image";
import { formatINR } from "@/lib/utils";
import type { MenuItem } from "@/types";

export function MenuItemCard({ item }: { item: MenuItem }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-line bg-white/50 p-3">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
        <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-display text-sm font-semibold text-ink">{item.name}</h4>
          <span className="price-mono shrink-0 text-sm font-bold text-ink">
            {formatINR(item.price)}
          </span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{item.description}</p>
      </div>
    </div>
  );
}
