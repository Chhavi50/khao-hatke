import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RestaurantNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="text-5xl">🧾</span>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
        This place went off the menu.
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        We couldn&rsquo;t find the restaurant you&rsquo;re looking for.
      </p>
      <Link href="/restaurants" className="mt-6">
        <Button variant="primary">Back to restaurants</Button>
      </Link>
    </div>
  );
}
