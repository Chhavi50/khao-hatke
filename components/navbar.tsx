import Link from "next/link";
import { Search, MapPin, UserRound } from "lucide-react";

const NAV_LINKS = [
  { label: "Discover", href: "/" },
  { label: "Restaurants", href: "/restaurants" },
  { label: "Cafes", href: "/restaurants?category=cafe" },
  { label: "Deals", href: "/deals" },
  { label: "Favorites", href: "/favorites" },
  { label: "Compare", href: "/compare" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-base">
            🍛
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-ink">
            Khao Hatke
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-paper-dim hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-paper-dim hover:text-ink md:hidden"
          >
            <Search className="h-5 w-5" />
          </button>
          <Link
            href="/restaurants"
            aria-label="Choose location"
            className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft hover:bg-paper-dim hover:text-ink sm:flex"
          >
            <MapPin className="h-4 w-4 text-chili" />
            Tricity &amp; Delhi
          </Link>
          <Link
            href="/profile"
            aria-label="Login or profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper hover:bg-ink/90"
          >
            <UserRound className="h-4.5 w-4.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
