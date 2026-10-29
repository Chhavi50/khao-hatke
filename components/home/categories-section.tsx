import Link from "next/link";
import { Sparkles, ChevronRight } from "lucide-react";
import { CategoryCard } from "@/components/category-card";

export interface CategoryItem {
  emoji: string;
  label: string;
  href: string;
}

export const CATEGORIES: CategoryItem[] = [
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

interface CategoriesSectionProps {
  categories?: CategoryItem[];
}

export function CategoriesSection({ categories = CATEGORIES }: CategoriesSectionProps) {
  return (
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
        {categories.map((c) => (
          <CategoryCard key={c.label} {...c} />
        ))}
      </div>
    </section>
  );
}

