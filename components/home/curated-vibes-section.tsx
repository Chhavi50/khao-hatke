import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface CuratedVibeItem {
  emoji: string;
  title: string;
  desc: string;
  href: string;
}

export const PERFECT_FOR: CuratedVibeItem[] = [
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

interface CuratedVibesSectionProps {
  vibes?: CuratedVibeItem[];
}

export function CuratedVibesSection({ vibes = PERFECT_FOR }: CuratedVibesSectionProps) {
  return (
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
          {vibes.map((p) => (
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
  );
}

