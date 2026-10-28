"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, UtensilsCrossed, PlusCircle, LogOut, ArrowUpRight } from "lucide-react";

export function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  // If on login page, do not render top navigation bar
  if (pathname === "/admin/login") {
    return null;
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      window.location.href = "/admin/login";
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const navLinks = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/restaurants", label: "Restaurants", icon: UtensilsCrossed },
    { href: "/admin/restaurants/new", label: "Add Place", icon: PlusCircle },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#16120E]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="rounded-lg bg-chili px-2 py-0.5 text-xs font-black uppercase tracking-wider text-white">
              Admin
            </span>
            <span className="font-display font-bold text-lg text-ink">
              Khao Hatke <span className="text-amber-500 text-xs font-normal">Console</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                      : "text-ink-soft hover:text-ink hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/restaurants"
            target="_blank"
            className="hidden sm:flex items-center gap-1 text-xs text-ink-soft hover:text-ink transition-colors"
          >
            <span>Public Website</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1A1410] px-3 py-1.5 text-xs font-semibold text-stone-300 hover:text-white hover:border-chili/40 hover:bg-chili/10 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
