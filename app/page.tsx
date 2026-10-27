import Link from "next/link";
import { SearchBar } from "@/components/search-bar";
import { CategoryCard } from "@/components/category-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { restaurants } from "@/data/restaurants";
import { ArrowRight } from "lucide-react";

const SUGGESTED_SEARCHES = [
  "Best cafes near me",
  "Pizza under ₹300",
  "Study cafes",
  "Date night",
  "Best restaurants under ₹1000",
];

const CATEGORIES = [
  { emoji: "☕", label: "Cafes", href: "/restaurants?category=cafe" },
  { emoji: "🍕", label: "Pizza", href: "/restaurants?category=pizza" },
  { emoji: "🍔", label: "Burgers", href: "/restaurants?category=burgers" },
  { emoji: "🍜", label: "Chinese", href: "/restaurants?category=chinese" },
  { emoji: "🍛", label: "Indian", href: "/restaurants?category=indian" },
  { emoji: "🍰", label: "Desserts", href: "/restaurants?category=desserts" },
  { emoji: "🥗", label: "Healthy", href: "/restaurants?category=healthy" },
  { emoji: "🥞", label: "Breakfast", href: "/restaurants?category=breakfast" },
  { emoji: "❤️", label: "Date Night", href: "/restaurants?tag=date" },
  { emoji: "📚", label: "Study Spots", href: "/restaurants?tag=study" },
];

const PERFECT_FOR = [
  { emoji: "📚", title: "Study", desc: "Quiet cafes with Wi-Fi and comfortable seating." },
  { emoji: "💻", title: "Work", desc: "Good Wi-Fi, charging points and longer seating." },
  { emoji: "❤️", title: "Date", desc: "Good ambience and suitable pricing." },
  { emoji: "👯", title: "Friends", desc: "Casual restaurants with group-friendly seating." },
  { emoji: "🎂", title: "Celebrations", desc: "Birthday and celebration-friendly places." },
  { emoji: "🌙", title: "Late Night", desc: "Restaurants and cafes open late." },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Search", desc: "Tell us what you're craving." },
  { step: "02", title: "Compare", desc: "Compare prices, deals, ratings and restaurants." },
  { step: "03", title: "Choose", desc: "Pick the option that gives you the best value." },
];

export default function HomePage() {
  const deals = [...restaurants].sort((a, b) => {
    const savingsA =
      a.listedPrice !== null && a.bestPrice !== null && a.listedPrice > a.bestPrice
        ? a.listedPrice - a.bestPrice
        : 0;
    const savingsB =
      b.listedPrice !== null && b.bestPrice !== null && b.listedPrice > b.bestPrice
        ? b.listedPrice - b.bestPrice
        : 0;
    return savingsB - savingsA;
  });
  const trending = [...restaurants].sort((a, b) => b.reviewCount - a.reviewCount);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
          <span className="ticket-stub inline-block bg-turmeric-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-turmeric-700">
            Now comparing prices across the Tricity &amp; Delhi
          </span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Find food. Compare deals.
            <br />
            <span className="text-chili">Eat better.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-ink-soft sm:text-lg">
            Discover cafes and restaurants, compare prices and offers, and find the best place to eat.
          </p>

          <div className="mx-auto mt-9 max-w-2xl">
            <SearchBar />
          </div>

          <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-center gap-2">
            {SUGGESTED_SEARCHES.map((s) => (
              <Link
                key={s}
                href={`/restaurants?q=${encodeURIComponent(s)}`}
                className="rounded-full border border-line bg-white/60 px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Popular categories</h2>
        <div className="mt-6 flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible lg:grid-cols-10">
          {CATEGORIES.map((c) => (
            <CategoryCard key={c.label} {...c} />
          ))}
        </div>
      </section>

      {/* Best deals near you */}
      <section className="border-y border-line bg-paper-dim/50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Best deals near you
              </h2>
              <p className="mt-1 text-sm text-ink-soft">Demo pricing — swap in live data once integrations are connected.</p>
            </div>
            <Link
              href="/deals"
              className="hidden items-center gap-1 text-sm font-semibold text-chili hover:underline sm:flex"
            >
              See all deals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {deals.slice(0, 3).map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </div>
      </section>

      {/* Trending restaurants */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Trending restaurants</h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trending.slice(0, 3).map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      </section>

      {/* Perfect for... */}
      <section className="border-y border-line bg-paper-dim/50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Perfect for...</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PERFECT_FOR.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-line bg-white/60 p-5 transition-colors hover:border-ink"
              >
                <span className="text-2xl">{p.emoji}</span>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink">{p.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How Khao Hatke works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-2xl font-bold text-ink sm:text-3xl">
          How Khao Hatke works
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {HOW_IT_WORKS.map((s) => (
            <div key={s.step} className="text-center">
              <span className="price-mono text-sm font-bold text-chili">{s.step}</span>
              <h3 className="mt-2 font-display text-xl font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
