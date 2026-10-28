"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { Loader2, AlertCircle } from "lucide-react";
import type { Restaurant } from "@/types";

export default function EditRestaurantPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchRestaurant = async () => {
      try {
        const res = await fetch(`/api/admin/restaurants/${id}`);
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (!res.ok) {
          throw new Error("Restaurant not found or could not be loaded.");
        }
        const data = await res.json();
        setRestaurant(data.restaurant);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchRestaurant();
  }, [id, router]);

  if (isLoading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-4xl items-center justify-center px-4">
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
          <span>Loading restaurant details...</span>
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="flex items-center gap-3 rounded-2xl border border-chili/40 bg-chili/10 p-6 text-chili">
          <AlertCircle className="h-6 w-6 shrink-0" />
          <div>
            <h3 className="font-display font-bold text-lg">Unable to edit</h3>
            <p className="mt-1 text-xs">{error || "Restaurant was not found."}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Edit Restaurant
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Updating details for <strong className="text-ink">{restaurant.name}</strong> ({restaurant.city}).
        </p>
      </div>

      <RestaurantForm initialData={restaurant} isEdit />
    </div>
  );
}
