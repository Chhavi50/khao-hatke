"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, UserRound, Menu, X, ArrowRight, LogIn } from "lucide-react";
import type { AuthUser } from "@/components/auth-panel";

const NAV_LINKS = [
  { label: "Discover", href: "/" },
  { label: "Restaurants", href: "/restaurants" },
  { label: "Cafes", href: "/restaurants?category=cafe" },
  { label: "Deals", href: "/deals" },
  { label: "Favorites", href: "/favorites" },
  { label: "Compare", href: "/compare" },
  { label: "Admin", href: "/admin" },
];

export function Navbar() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const loadCurrentUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { authenticated?: boolean; user?: AuthUser | null };
        setAuthUser(data.authenticated && data.user ? data.user : null);
      }
    } catch {
      // Ignore transient auth check errors
    }
  }, []);

  useEffect(() => {
    void loadCurrentUser();
    window.addEventListener("khao-auth-change", loadCurrentUser);
    return () => window.removeEventListener("khao-auth-change", loadCurrentUser);
  }, [loadCurrentUser]);

  // Close menus on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
        setIsSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus search input when search opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setIsSearchOpen(false);
    setIsMenuOpen(false);
    if (trimmed) {
      router.push(`/restaurants?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/restaurants");
    }
  }

  function handleNavClick() {
    setIsMenuOpen(false);
    setIsSearchOpen(false);
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#0E0B08]/85 backdrop-blur-xl transition-all duration-300"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={handleNavClick}
          className="group flex items-center gap-2.5 transition-transform active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-chili via-orange-600 to-amber-500 shadow-glow-orange text-lg">
            🍛
          </span>
          <div className="flex flex-col">
            <span className="font-display text-xl font-black tracking-tight text-white transition-colors group-hover:text-amber-400">
              Khao Hatke
            </span>
            <span className="text-[10px] font-medium tracking-wide text-stone-400">
              Smart Food Discovery
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-all active:scale-95 ${
                link.label === "Admin"
                  ? "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 font-semibold border border-amber-500/20"
                  : "text-stone-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen((prev) => !prev);
              if (isMenuOpen) setIsMenuOpen(false);
            }}
            aria-label={isSearchOpen ? "Close search bar" : "Search restaurants"}
            aria-expanded={isSearchOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-white/[0.08] hover:text-white md:hidden"
          >
            {isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          {/* Location Badge (Tablet & Desktop) */}
          <Link
            href="/restaurants"
            aria-label="Choose location"
            className="hidden h-10 items-center gap-2 rounded-full border border-white/[0.08] bg-stone-900/60 px-3.5 text-xs font-semibold text-stone-200 backdrop-blur-md transition-colors hover:border-orange-500/40 hover:text-white sm:flex"
          >
            <MapPin className="h-3.5 w-3.5 text-orange-500 animate-pulse" />
            <span>Tricity &amp; Delhi</span>
          </Link>

          {/* Profile / Auth Link */}
          {authUser ? (
            <Link
              href="/profile"
              onClick={handleNavClick}
              aria-label="User profile and food passport"
              className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-gradient-to-b from-stone-800 to-stone-900 px-3 text-xs font-semibold text-stone-200 transition-all hover:border-orange-500/50 hover:text-white hover:shadow-[0_0_15px_rgba(249,115,22,0.3)] active:scale-95"
            >
              <UserRound className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline max-w-[90px] truncate">{authUser.name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              onClick={handleNavClick}
              aria-label="Sign in or create account"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-stone-100 transition-all hover:border-orange-500/50 hover:bg-orange-500/15 hover:text-white active:scale-95"
            >
              <LogIn className="h-3.5 w-3.5 text-orange-400" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Admin Dashboard Link */}
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-400 hover:bg-orange-500 hover:text-white transition-colors"
          >
            <span>Admin</span>
          </Link>

          {/* Mobile Hamburger Menu Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen((prev) => !prev);
              if (isSearchOpen) setIsSearchOpen(false);
            }}
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation-drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-white/[0.08] hover:text-white md:hidden"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Field */}
      {isSearchOpen && (
        <div className="border-t border-white/[0.08] bg-[#120F0D]/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search restaurants, cuisines, dishes..."
                className="w-full rounded-full border border-white/10 bg-stone-900/80 py-2 pl-9 pr-3 text-sm text-white placeholder:text-stone-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-chili px-4 py-2 text-xs font-bold text-white shadow-glow-orange"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {isMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-white/[0.08] bg-[#120F0D]/95 px-4 py-4 shadow-2xl backdrop-blur-2xl md:hidden"
        >
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={handleNavClick}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-stone-200 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <span className={link.label === "Admin" ? "text-amber-400 font-semibold" : ""}>{link.label}</span>
                <ArrowRight className="h-4 w-4 text-stone-500" />
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-white/[0.08] pt-4 space-y-2">
            <Link
              href="/restaurants"
              onClick={handleNavClick}
              className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:bg-white/[0.06]"
            >
              <MapPin className="h-4 w-4 text-orange-500" />
              <span>Location: Tricity &amp; Delhi</span>
            </Link>
            <Link
              href={authUser ? "/profile" : "/login"}
              onClick={handleNavClick}
              className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:bg-white/[0.06]"
            >
              {authUser ? (
                <>
                  <UserRound className="h-4 w-4 text-amber-500" />
                  <span>{authUser.name} (Profile)</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 text-orange-400" />
                  <span>Sign In / Create Account</span>
                </>
              )}
            </Link>
            <Link
              href="/admin"
              onClick={handleNavClick}
              className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-orange-400 transition-colors hover:bg-orange-500/10"
            >
              <span>⚙ Admin Management Dashboard</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
