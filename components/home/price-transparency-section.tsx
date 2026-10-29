import { Scale, CheckCircle2 } from "lucide-react";

export function PriceTransparencySection() {
  return (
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
  );
}

