"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Tag, Scale, Heart } from "lucide-react";
import { useFavorites } from "@/components/favorites-provider";
import { useCompare } from "@/components/compare-provider";

export function MobileNav() {
  const pathname = usePathname();
  const { favoriteIds } = useFavorites();
  const { selectedIds } = useCompare();

  const NAV_ITEMS = [
    { label: "Home", href: "/", icon: Home, active: pathname === "/" },
    {
      label: "Discover",
      href: "/restaurants",
      icon: Compass,
      active: pathname.startsWith("/restaurants"),
    },
    {
      label: "Deals",
      href: "/deals",
      icon: Tag,
      active: pathname.startsWith("/deals"),
    },
    {
      label: "Compare",
      href: "/compare",
      icon: Scale,
      active: pathname.startsWith("/compare"),
      badge: selectedIds.length > 0 ? selectedIds.length : undefined,
    },
    {
      label: "Favorites",
      href: "/favorites",
      icon: Heart,
      active: pathname.startsWith("/favorites"),
      badge: favoriteIds.length > 0 ? favoriteIds.length : undefined,
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 block md:hidden px-3 pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#161310]/90 px-3 py-2 shadow-2xl backdrop-blur-xl">
        <ul className="flex items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label} className="relative">
                <Link
                  href={item.href}
                  className={`flex flex-col items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-medium transition-all ${
                    item.active
                      ? "text-orange-500 font-semibold"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className={`h-5 w-5 transition-transform ${
                        item.active ? "scale-110 stroke-[2.2]" : "stroke-[1.75]"
                      }`}
                    />
                    {typeof item.badge === "number" && (
                      <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-chili px-1 text-[9px] font-bold text-white shadow-sm">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span>{item.label}</span>
                  {item.active && (
                    <span className="h-1 w-1 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
