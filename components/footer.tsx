import Link from "next/link";

const COLUMNS = [
  {
    heading: "Discover",
    links: [
      { label: "Restaurants", href: "/restaurants" },
      { label: "Cafes", href: "/restaurants?category=cafe" },
      { label: "Deals", href: "/deals" },
      { label: "Favorites", href: "/favorites" },
      { label: "Compare prices", href: "/compare" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About Khao Hatke", href: "/about" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Contact", href: "/contact" },
      { label: "Admin Console", href: "/admin/login" },
    ],
  },
  {
    heading: "Cities",
    links: [
      { label: "Chandigarh", href: "/restaurants?city=chandigarh" },
      { label: "Mohali", href: "/restaurants?city=mohali" },
      { label: "Panchkula", href: "/restaurants?city=panchkula" },
      { label: "Delhi", href: "/restaurants?city=delhi" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0B0907] relative pb-20 md:pb-6">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-chili to-amber-500 text-base shadow-glow-orange text-white">
                🍛
              </span>
              <span className="font-display text-xl font-extrabold text-ink">Khao Hatke</span>
            </div>
            <p className="mt-3 max-w-xs text-xs sm:text-sm text-ink-soft leading-relaxed">
              Find food. Compare deals. Eat better. Transparent price intelligence across Chandigarh, Mohali, Panchkula &amp; Delhi.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">{col.heading}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className={`text-xs sm:text-sm transition-colors ${
                        link.href === "/admin/login"
                          ? "text-amber-500/80 hover:text-amber-400 font-medium"
                          : "text-ink-soft hover:text-chili"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-ink-soft sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Khao Hatke. Cross-platform price comparison &amp; food discovery.</p>
          <p className="text-ink-soft/80">Made for diners who value taste and honesty.</p>
        </div>
      </div>
    </footer>
  );
}
