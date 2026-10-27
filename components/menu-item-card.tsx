import Image from "next/image";
import { Scale } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { MenuItem } from "@/types";

export function MenuItemCard({
  item,
  hasPriceComparison = false,
}: {
  item: MenuItem;
  hasPriceComparison?: boolean;
}) {
  return (
    <div className="glass-card group flex gap-3.5 rounded-2xl border border-white/10 bg-[#1A1410]/80 p-3.5 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-chili/40 hover:-translate-y-0.5">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes="80px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {item.popular && (
          <span className="absolute top-1 left-1 rounded bg-chili/90 px-1 py-0.5 text-[9px] font-bold text-white">
            ★ Popular
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-ink group-hover:text-chili transition-colors">
              {item.name}
            </h4>
            <span className="price-mono shrink-0 text-sm font-extrabold text-chili">
              {formatINR(item.price)}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-ink-soft leading-relaxed">{item.description}</p>
        </div>

        {hasPriceComparison && (
          <a
            href="#price-comparison"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-curry hover:text-amber-300 transition-colors"
          >
            <Scale className="h-3 w-3" />
            <span>Compare channel prices ↓</span>
          </a>
        )}
      </div>
    </div>
  );
}
