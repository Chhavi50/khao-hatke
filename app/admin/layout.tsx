import Link from "next/link";
import {
  LayoutDashboard,
  UtensilsCrossed,
  PlusCircle,
  MenuSquare,
  Scale,
  Sparkles,
  Tag,
  Settings,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/restaurants", label: "Restaurants", icon: UtensilsCrossed },
  { href: "/admin/restaurants/new", label: "Add Restaurant", icon: PlusCircle },
  { href: "/admin/menu", label: "Menu & Dishes", icon: MenuSquare },
  { href: "/admin/prices", label: "Price Comparisons", icon: Scale },
  { href: "/admin/deals", label: "Deals & Offers", icon: Sparkles },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/settings", label: "System & Setup", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0e0c0a] text-stone-200">
      {/* Top Admin Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-orange-500/20 bg-[#16120e]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 font-bold text-white shadow-md shadow-orange-950/40">
                KH
              </span>
              <span>Khao Hatke</span>
              <span className="rounded-md border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-orange-400">
                Admin
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-900/60 px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-orange-500/40 hover:text-white"
            >
              <span>View Public Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="border-t border-stone-800/60 bg-[#120e0b]/70">
          <div className="mx-auto flex max-w-7xl overflow-x-auto px-4 py-2 sm:px-6 lg:px-8 scrollbar-none">
            <nav className="flex items-center gap-1 text-xs">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-stone-400 transition-colors hover:bg-orange-500/10 hover:text-orange-300 focus:outline-none"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
