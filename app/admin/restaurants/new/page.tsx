import { RestaurantForm } from "@/components/admin/restaurant-form";

export const metadata = {
  title: "Add Restaurant | Khao Hatke Admin",
};

export default function NewRestaurantPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Add New Restaurant
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Register a new venue manually with detailed menus, contact details, photos, and location.
        </p>
      </div>

      <RestaurantForm />
    </div>
  );
}
