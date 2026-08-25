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
    <footer className="border-t border-line bg-paper-dim">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-base">
                🍛
              </span>
              <span className="font-display text-lg font-bold text-ink">Khao Hatke</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-ink-soft">
              Find food. Compare deals. Eat better. A smarter way to decide where to spend your money.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="text-sm font-semibold text-ink">{col.heading}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-soft hover:text-chili"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-ink-soft sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Khao Hatke. All prices shown are demo data for development.</p>
          <p>Made for people who hate overpaying for food.</p>
        </div>
      </div>
    </footer>
  );
}
