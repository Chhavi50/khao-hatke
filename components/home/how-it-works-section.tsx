export interface StepItem {
  step: string;
  title: string;
  desc: string;
}

export const HOW_IT_WORKS_STEPS: StepItem[] = [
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

interface HowItWorksSectionProps {
  steps?: StepItem[];
}

export function HowItWorksSection({ steps = HOW_IT_WORKS_STEPS }: HowItWorksSectionProps) {
  return (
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
        {steps.map((s) => (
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
  );
}

