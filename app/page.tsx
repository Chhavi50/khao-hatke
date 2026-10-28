import Link from "next/link";
import Image from "next/image";
import { SearchBar } from "@/components/search-bar";
import { CategoryCard } from "@/components/category-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { restaurants as demoRestaurants } from "@/data/restaurants";
import { getPublishedRestaurants } from "@/lib/db/restaurants";
import { ArrowRight, Flame, Sparkles, TrendingDown, CheckCircle2, ChevronRight, Scale } from "lucide-react";
import { formatINR } from "@/lib/utils";

const SUGGESTED_SEARCHES = [
  "Wood-fired Pizza",
  "Butter Chicken",
  "Truffle Burger",
  "Cold Coffee",
  "Breakfast",
  "Study Cafes",
];

const CATEGORIES = [
  { emoji: "🍔", label: "Burgers", href: "/restaurants?category=burgers" },
  { emoji: "🍕", label: "Pizza", href: "/restaurants?category=pizza" },
  { emoji: "🍗", label: "Chicken", href: "/restaurants?q=chicken" },
  { emoji: "🍟", label: "Fast Food", href: "/restaurants?category=fast-food" },
  { emoji: "☕", label: "Cafes", href: "/restaurants?category=cafe" },
  { emoji: "🍛", label: "Indian", href: "/restaurants?category=indian" },
  { emoji: "🍜", label: "Chinese", href: "/restaurants?category=chinese" },
  { emoji: "🍰", label: "Desserts", href: "/restaurants?category=desserts" },
  { emoji: "🥗", label: "Healthy", href: "/restaurants?category=healthy" },
  { emoji: "🥞", label: "Breakfast", href: "/restaurants?category=breakfast" },
];

const PERFECT_FOR = [
  {
    emoji: "📚",
    title: "Study & Remote Work",
    desc: "Quiet cafes with Wi-Fi, power sockets, and no loud afternoon music.",
    href: "/restaurants?tag=study",
  },
  {
    emoji: "❤️",
    title: "Romantic Dates",
    desc: "Intimate candle-lit ambience with great food and wine pairings.",
    href: "/restaurants?tag=date",
  },
  {
    emoji: "👯",
    title: "Friends & Hangouts",
    desc: "Vibrant casual spots with sharing platters and group tables.",
    href: "/restaurants?tag=friends",
  },
  {
    emoji: "🌙",
    title: "Late Night Cravings",
    desc: "Open past midnight for wood-fired pizzas, rolls, and cold coffees.",
    href: "/restaurants?tag=late",
  },
  {
    emoji: "🎂",
    title: "Celebrations",
    desc: "Spacious family dining and party spots with memorable desserts.",
    href: "/restaurants?tag=celebrations",
  },
  {
    emoji: "🌱",
    title: "Healthy Bowls",
    desc: "Fresh quinoa bowls, organic cold-pressed juices, and superfood salads.",
    href: "/restaurants?category=healthy",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Search Your Craving",
    desc: "Look up any dish, cafe, or restaurant across Chandigarh, Mohali, Panchkula & Delhi.",
  },
  {
    step: "02",
    title: "Compare Honest Prices",
    desc: "We analyze in-store menus, packaging, platform fees, and aggregator markups side-by-side.",
  },
  {
    step: "03",
    title: "Save on Every Order",
    desc: "Choose dine-in, direct takeaway, or the cheapest delivery app without hidden surprises.",
  },
];

export default async function HomePage() {
  const dbRestaurants = await getPublishedRestaurants();
  const restaurants = dbRestaurants.length > 0 ? dbRestaurants : demoRestaurants;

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

  const popular = [...restaurants].sort((a, b) => b.reviewCount - a.reviewCount);
  const featuredDealRestaurant = restaurants.find((r) => r.id === "r3") || restaurants[0];

  return (
    <div className="relative pb-24 md:pb-16 overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-chili/15 blur-[140px]" />
      <div className="pointer-events-none absolute top-96 right-0 -z-10 h-[400px] w-[500px] rounded-full bg-turmeric/10 blur-[130px]" />

      {/* Hero Section (Reference 1 & 3 Direction) */}
      <section className="relative px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Left Column: Core Value Proposition */}
            <div className="text-center lg:col-span-7 lg:text-left">
              {/* Status Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-semibold text-orange-400 shadow-glow-orange backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500"></span>
                </span>
                <span className="tracking-wide">LIVE DATA · TRICITY &amp; DELHI RADIUS</span>
              </div>

              {/* Main Headline (Ref 1 Style) */}
              <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl xl:text-7xl leading-[1.06]">
                Every restaurant.{" "}
                <span className="block bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_4px_30px_rgba(249,115,22,0.4)]">
                  Compared.
                </span>
                Right now.
              </h1>

              {/* Concise Supporting Copy */}
              <p className="mt-4 text-base leading-relaxed text-stone-300 sm:text-lg max-w-2xl mx-auto lg:mx-0">
                Stop guessing prices on your phone. Khao Hatke compares in-store printed menus, aggregator markups,
                and packaging fees side-by-side — so you walk in knowing the honest price.
              </p>

              {/* Primary Search Bar */}
              <div className="mt-7 max-w-2xl mx-auto lg:mx-0">
                <SearchBar placeholder="Search burgers, wood-fired pizza, cafes..." />
              </div>

              {/* Quick Actions & Trending Searches */}
              <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <Link
                  href="/restaurants"
                  className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-orange"
                >
                  <span>Find Your Spot</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/compare"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 hover:border-white/25 transition-all backdrop-blur-md"
                >
                  <Scale className="h-4 w-4 text-orange-400" />
                  <span>See Live Comparison</span>
                </Link>
              </div>

              {/* Trending Pill Tags */}
              <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span className="text-xs font-medium text-stone-400">Trending:</span>
                {SUGGESTED_SEARCHES.slice(0, 4).map((s) => (
                  <Link
                    key={s}
                    href={`/restaurants?q=${encodeURIComponent(s)}`}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-stone-300 transition-all hover:border-orange-500/40 hover:bg-white/10 hover:text-white"
                  >
                    {s}
                  </Link>
                ))}
              </div>

              {/* Metrics Row (Reference 1 & 3) */}
              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-6 max-w-lg mx-auto lg:mx-0">
                <div>
                  <p className="font-display text-xl sm:text-2xl font-extrabold text-orange-400">50+</p>
                  <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Spots Audited</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-extrabold text-white">Up to 35%</p>
                  <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Meal Savings</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-400">4.8 ★</p>
                  <p className="text-[11px] sm:text-xs text-stone-400 font-medium">Diner Community</p>
                </div>
              </div>
            </div>

            {/* Right Column: Floating Dark Live Showcase Mockup (Reference 1 & 3) */}
            <div className="lg:col-span-5 relative">
              {/* Outer Glow */}
              <div className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-transparent blur-2xl" />

              {/* Floating Mockup Card */}
              <div className="relative mx-auto w-full max-w-sm sm:max-w-md rounded-3xl border border-white/15 bg-gradient-to-b from-[#1E1813]/95 via-[#14110E]/95 to-[#0E0C0A]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-2xl">
                {/* Mockup Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-stone-300">Live Dine-In vs Delivery</span>
                  </div>
                  <span className="rounded-full bg-red-500/20 border border-red-500/30 px-2 py-0.5 text-[10px] font-bold text-red-400 uppercase">
                    ● LIVE
                  </span>
                </div>

                {/* Main Showcase Item */}
                <div className="relative mt-3.5 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10">
                  <Image
                    src={featuredDealRestaurant.image}
                    alt={featuredDealRestaurant.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 420px"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                  {/* Floating savings pill */}
                  <div className="absolute top-3 left-3 rounded-full border border-orange-500/50 bg-black/75 px-3 py-1 text-xs font-bold text-orange-400 backdrop-blur-md shadow-glow-orange">
                    Save ₹72 (28%)
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div>
                      <p className="font-display text-base font-bold text-white">{featuredDealRestaurant.name}</p>
                      <p className="text-xs text-stone-300">{featuredDealRestaurant.cuisines[0]} · {featuredDealRestaurant.city}</p>
                    </div>
                    <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold text-black">
                      ★ {featuredDealRestaurant.rating}
                    </span>
                  </div>
                </div>

                {/* Price Breakdown Component (Real Live Math) */}
                <div className="mt-3.5 space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-stone-300">
                      <span>🍽️</span> Direct Dine-In
                    </span>
                    <span className="price-mono font-bold text-emerald-400 text-sm">
                      {formatINR(featuredDealRestaurant.bestPrice ?? 189)} <span className="text-[10px] uppercase font-sans text-emerald-500/90 font-bold ml-1">Lowest</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-1.5">
                    <span className="flex items-center gap-1.5 text-stone-400">
                      <span>🛵</span> Delivery Apps
                    </span>
                    <span className="price-mono font-medium text-stone-400 line-through text-sm">
                      {formatINR(featuredDealRestaurant.listedPrice ?? 261)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-1.5 text-orange-400 font-semibold">
                    <span>Net Takeaway/Dine-in Savings:</span>
                    <span className="font-bold price-mono text-sm">
                      +{formatINR((featuredDealRestaurant.listedPrice ?? 261) - (featuredDealRestaurant.bestPrice ?? 189))}
                    </span>
                  </div>
                </div>

                {/* Quick Interactive Mini-List (Reference 1 Card List) */}
                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <Link
                    href={`/restaurants/${featuredDealRestaurant.slug}#price-comparison`}
                    className="w-full text-center rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white shadow-glow-orange hover:bg-orange-600 transition-colors"
                  >
                    Compare Menu Prices
                  </Link>
                  <Link
                    href={`/compare?add=${featuredDealRestaurant.id}`}
                    className="w-full text-center rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-stone-300 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    Add to Compare
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Horizontal Carousel */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-chili" />
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Browse by Craving</h2>
          </div>
          <Link
            href="/restaurants"
            className="flex items-center gap-1 text-xs font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>All Categories</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-3 sm:grid sm:grid-cols-5 sm:overflow-visible lg:grid-cols-10">
          {CATEGORIES.map((c) => (
            <CategoryCard key={c.label} {...c} />
          ))}
        </div>
      </section>

      {/* Featured Promotional Banner (Reference-Inspired Deal Card) */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#241A13]/95 via-[#181310]/95 to-[#120E0C]/95 p-6 shadow-card backdrop-blur-xl sm:p-10">
          {/* Subtle warm glow inside card */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-chili/25 blur-3xl" />

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Content */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-chili/40 bg-chili/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-chili">
                <Flame className="h-3.5 w-3.5 fill-chili text-chili" />
                Featured Value Pick
              </div>

              <h3 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-4xl">
                Wood-Fired Pizza &amp; Sides Combo
              </h3>

              <p className="mt-2 text-sm sm:text-base text-ink-soft leading-relaxed max-w-xl">
                Thin-crust artisanal pizza paired with garlic knots and dip at{" "}
                <strong className="text-ink">{featuredDealRestaurant.name}</strong> ({featuredDealRestaurant.city}).
                Direct dine-in saves up to ₹100 compared to third-party delivery apps.
              </p>

              {/* Price comparison highlight strip */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-md">
                  <span className="block text-[10px] uppercase tracking-wider text-ink-soft">Direct In-Store</span>
                  <span className="price-mono text-lg font-extrabold text-ink">
                    {formatINR(featuredDealRestaurant.bestPrice ?? 249)}
                  </span>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-md">
                  <span className="block text-[10px] uppercase tracking-wider text-ink-soft">Delivery Apps</span>
                  <span className="price-mono text-lg font-semibold text-ink-soft line-through">
                    {formatINR(featuredDealRestaurant.listedPrice ?? 349)}
                  </span>
                </div>

                <div className="rounded-xl border border-curry/30 bg-curry/15 px-3 py-2 text-curry font-bold text-sm">
                  Save {formatINR((featuredDealRestaurant.listedPrice ?? 349) - (featuredDealRestaurant.bestPrice ?? 249))} Direct!
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={`/restaurants/${featuredDealRestaurant.slug}`}
                  className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-glow-orange"
                >
                  <span>Compare Prices</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/deals"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-ink hover:bg-white/10 transition-colors"
                >
                  Explore All Deals
                </Link>
              </div>
            </div>

            {/* Right Food Image */}
            <div className="relative mx-auto aspect-square w-full max-w-sm sm:max-w-md lg:col-span-5">
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
                <Image
                  src={featuredDealRestaurant.image}
                  alt={featuredDealRestaurant.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 400px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                  <span>{featuredDealRestaurant.name}</span>
                  <span className="rounded-full bg-chili px-2 py-0.5 text-[11px] font-bold">
                    ⭐ {featuredDealRestaurant.rating}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Now Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🔥</span>
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Popular Now</h2>
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              Most reviewed and frequented spots in the Tricity and Delhi.
            </p>
          </div>

          <Link
            href="/restaurants"
            className="hidden sm:flex items-center gap-1 text-sm font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {popular.slice(0, 3).map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      </section>

      {/* The Khao Hatke Differentiator: Real Price Transparency */}
      <section className="border-y border-white/10 bg-[#14100D]/80 backdrop-blur-md py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-curry/30 bg-curry/15 px-3 py-1 text-xs font-bold text-curry uppercase tracking-wider">
              <Scale className="h-3.5 w-3.5" />
              The Khao Hatke Advantage
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-ink sm:text-4xl">
              Why Diners Love Comparing on Khao Hatke
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-soft">
              Delivery apps often markup menu prices by 10–25% before adding packaging, delivery, and
              handling fees. Here is an actual typical breakdown:
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Direct Dine-In */}
            <div className="glass-card relative overflow-hidden rounded-2xl p-5 border border-curry/40 bg-[#161B14]/90 shadow-glow-orange">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-curry/20 px-2 py-0.5 text-[10px] font-bold text-curry uppercase tracking-wider">
                  Lowest Price
                </span>
                <span className="text-xl">🍽️</span>
              </div>
              <h4 className="mt-3 font-display text-base font-bold text-ink">Direct Dine-In</h4>
              <p className="mt-1 text-xs text-ink-soft">Physical in-store printed menu</p>
              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>Dish Subtotal</span>
                  <span className="font-semibold text-ink">₹180</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>Delivery &amp; Fees</span>
                  <span className="text-curry font-semibold">₹0</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>GST (5%)</span>
                  <span className="font-semibold text-ink">₹9</span>
                </div>
                <div className="flex justify-between items-baseline text-sm font-bold text-ink mt-3 pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span className="price-mono text-lg text-curry">₹189</span>
                </div>
              </div>
            </div>

            {/* Direct Takeaway */}
            <div className="glass-card rounded-2xl p-5 border border-white/10 bg-[#18130E]/80">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ink-soft uppercase tracking-wider">
                  Counter Pickup
                </span>
                <span className="text-xl">🛍️</span>
              </div>
              <h4 className="mt-3 font-display text-base font-bold text-ink">Direct Takeaway</h4>
              <p className="mt-1 text-xs text-ink-soft">Zero delivery surcharges</p>
              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>Dish Subtotal</span>
                  <span className="font-semibold text-ink">₹180</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>Packaging Fee</span>
                  <span className="font-semibold text-ink">₹10</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>GST (5%)</span>
                  <span className="font-semibold text-ink">₹10</span>
                </div>
                <div className="flex justify-between items-baseline text-sm font-bold text-ink mt-3 pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span className="price-mono text-lg text-ink">₹200</span>
                </div>
              </div>
            </div>

            {/* Platform A Delivery */}
            <div className="glass-card rounded-2xl p-5 border border-white/10 bg-[#18130E]/80">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ink-soft uppercase tracking-wider">
                  Aggregator A
                </span>
                <span className="text-xl">🛵</span>
              </div>
              <h4 className="mt-3 font-display text-base font-bold text-ink">Delivery App A</h4>
              <p className="mt-1 text-xs text-ink-soft">Online menu marked up ~8%</p>
              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>Dish Subtotal</span>
                  <span className="font-semibold text-ink">₹194</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>Del + Plat + Pkg</span>
                  <span className="text-chili font-semibold">₹60</span>
                </div>
                <div className="flex justify-between text-xs text-curry mt-1">
                  <span>Discount (10%)</span>
                  <span>-₹18</span>
                </div>
                <div className="flex justify-between items-baseline text-sm font-bold text-ink mt-3 pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span className="price-mono text-lg text-ink">₹248</span>
                </div>
              </div>
            </div>

            {/* Platform B Delivery */}
            <div className="glass-card rounded-2xl p-5 border border-white/10 bg-[#18130E]/80">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ink-soft uppercase tracking-wider">
                  Aggregator B
                </span>
                <span className="text-xl">🚲</span>
              </div>
              <h4 className="mt-3 font-display text-base font-bold text-ink">Delivery App B</h4>
              <p className="mt-1 text-xs text-ink-soft">Standard delivery markup</p>
              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="flex justify-between text-xs text-ink-soft">
                  <span>Dish Subtotal</span>
                  <span className="font-semibold text-ink">₹189</span>
                </div>
                <div className="flex justify-between text-xs text-ink-soft mt-1">
                  <span>Del + Plat + Pkg</span>
                  <span className="text-chili font-semibold">₹69</span>
                </div>
                <div className="flex justify-between text-xs text-curry mt-1">
                  <span>Discount (5%)</span>
                  <span>-₹9</span>
                </div>
                <div className="flex justify-between items-baseline text-sm font-bold text-ink mt-3 pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span className="price-mono text-lg text-ink">₹261</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-soft">
            <CheckCircle2 className="h-4 w-4 text-curry" />
            <span>Ordering direct or dining in saves you up to <strong className="text-curry font-bold">₹72 (28%)</strong> on this single dish alone!</span>
          </div>
        </div>
      </section>

      {/* Best Deals Near You */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-chili" />
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Highest Savings Deals
              </h2>
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              Real price discounts and promotional specials.
            </p>
          </div>

          <Link
            href="/deals"
            className="hidden sm:flex items-center gap-1 text-sm font-semibold text-chili hover:text-orange-400 transition-colors"
          >
            <span>See all deals</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {deals.slice(0, 3).map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      </section>

      {/* Curated Vibes: Perfect For... */}
      <section className="border-t border-white/10 bg-[#130F0C]/60 backdrop-blur-md py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Curated For Your Mood
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                Hand-picked places tailored to what you are doing right now.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PERFECT_FOR.map((p) => (
              <Link
                key={p.title}
                href={p.href}
                className="glass-card-interactive group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1A1410]/70 p-5 backdrop-blur-md transition-all duration-300 hover:border-chili/40 hover:-translate-y-1"
              >
                <div>
                  <span className="text-3xl block transition-transform group-hover:scale-110 duration-300">
                    {p.emoji}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink group-hover:text-chili transition-colors">
                    {p.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-soft leading-relaxed">{p.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-chili opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Explore spots</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How Khao Hatke Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-chili">Three Easy Steps</span>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
            How Khao Hatke Works
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            We do the math across apps and physical counters so you don&apos;t have to.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {HOW_IT_WORKS.map((s) => (
            <div
              key={s.step}
              className="glass-card rounded-2xl border border-white/10 bg-[#18130E]/70 p-6 text-center backdrop-blur-md transition-all hover:border-white/20"
            >
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-chili/15 border border-chili/30 text-chili font-mono text-sm font-extrabold shadow-glow-orange">
                {s.step}
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-ink-soft leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
