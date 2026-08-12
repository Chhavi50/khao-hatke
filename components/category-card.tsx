import Link from "next/link";

interface CategoryCardProps {
  emoji: string;
  label: string;
  href: string;
}

export function CategoryCard({ emoji, label, href }: CategoryCardProps) {
  return (
    <Link
      href={href}
      className="group flex min-w-[104px] flex-col items-center gap-2 rounded-2xl border border-line bg-white/50 px-4 py-4 text-center transition-all hover:-translate-y-1 hover:border-ink hover:shadow-card"
    >
      <span className="text-3xl transition-transform group-hover:scale-110">{emoji}</span>
      <span className="text-sm font-semibold text-ink">{label}</span>
    </Link>
  );
}
