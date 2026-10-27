import Link from "next/link";

interface CategoryCardProps {
  emoji: string;
  label: string;
  href: string;
  active?: boolean;
}

export function CategoryCard({ emoji, label, href, active = false }: CategoryCardProps) {
  return (
    <Link
      href={href}
      className={`group flex min-w-[92px] sm:min-w-[104px] flex-col items-center justify-center gap-2 rounded-2xl border px-3.5 py-4 text-center transition-all duration-300 ${
        active
          ? "border-orange-500/60 bg-orange-500/15 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.3)]"
          : "border-white/[0.08] bg-[#16120E]/75 text-stone-300 backdrop-blur-md hover:-translate-y-1 hover:border-orange-500/40 hover:bg-[#1E1813] hover:text-white hover:shadow-[0_8px_25px_rgba(0,0,0,0.5),0_0_15px_rgba(249,115,22,0.15)]"
      }`}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.04] text-2xl transition-transform duration-300 group-hover:scale-110">
        {emoji}
      </span>
      <span className="text-xs font-semibold tracking-tight">{label}</span>
    </Link>
  );
}
