import Link from "next/link";
import { Scale, TrendingDown, MapPin, Sparkles, CheckCircle2, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Us | Khao Hatke",
  description: "Learn about Khao Hatke and our mission to bring restaurant price transparency to diners in the Tricity and Delhi.",
};

const PILLARS = [
  {
    icon: Scale,
    title: "Side-by-Side Transparency",
    description:
      "We compare dine-in, takeaway, Swiggy, Zomato, and direct platform prices so you never overpay for your favorite dishes.",
  },
  {
    icon: TrendingDown,
    title: "Honest Deal Math",
    description:
      "We factor in hidden platform surcharges, packaging fees, and delivery rates to show genuine net savings, not inflated marketing hype.",
  },
  {
    icon: MapPin,
    title: "Tricity & Delhi Focused",
    description:
      "Built specifically for foodies across Chandigarh, Mohali, Panchkula, and Delhi with verified local spots and authentic menu pricing.",
  },
  {
    icon: ShieldCheck,
    title: "Independent & Unbiased",
    description:
      "No sponsored rankings or paid algorithm boosts. We prioritize the best value and dining experience for the consumer.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-semibold text-ink-soft">
          <Sparkles className="h-3.5 w-3.5 text-curry-600" />
          <span>About Khao Hatke</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          Eat better without overpaying.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
          Khao Hatke was born out of a simple frustration: the same butter chicken, artisanal pizza, or cold brew can
          differ in price by 20% to 50% depending on where and how you order. We make food pricing clear, accessible, and
          actionable.
        </p>
      </div>

      {/* Pillars Grid */}
      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 shadow-card backdrop-blur-md transition-all duration-300 hover:border-chili/40 hover:-translate-y-1"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-chili/25 to-amber-500/15 border border-white/10 text-chili shadow-glow-orange">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{pillar.title}</h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-ink-soft">{pillar.description}</p>
            </div>
          );
        })}
      </div>

      {/* How It Works Section */}
      <div className="glass-card mt-14 rounded-3xl border border-white/10 bg-[#16120E]/85 p-8 shadow-card backdrop-blur-xl sm:p-10">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">How Khao Hatke Works</h2>
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-curry" />
            <div>
              <h4 className="text-sm font-bold text-ink">1. Discover Authentic Local Places</h4>
              <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
                Explore curated restaurants and live OpenStreetMap / Google Places venues across Chandigarh and Delhi.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-curry" />
            <div>
              <h4 className="text-sm font-bold text-ink">2. Compare Platform Prices</h4>
              <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
                See transparent price tags for flagship dishes, delivery fees, and platform discounts before ordering.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-curry" />
            <div>
              <h4 className="text-sm font-bold text-ink">3. Unlock Genuine Deals &amp; Loyalty Perks</h4>
              <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
                Find active promo codes, dining coupons, and bank discounts to maximize your food budget.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/restaurants"
            className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-white shadow-glow-orange"
          >
            <span>Browse Restaurants</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-ink hover:bg-white/10 transition-colors"
          >
            Compare Places
          </Link>
        </div>
      </div>
    </div>
  );
}
