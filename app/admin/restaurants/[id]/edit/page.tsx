import { notFound } from "next/navigation";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { getAllRestaurantsForAdmin } from "@/lib/db/restaurants";

export const dynamic = "force-dynamic";

export default async function EditRestaurantPage({ params }: { params: { id: string } }) {
  const restaurants = await getAllRestaurantsForAdmin();
  const restaurant = restaurants.find((r) => r.id === params.id || r.slug === params.id);

  if (!restaurant) {
    notFound();
  }

  return <RestaurantForm initialData={restaurant} isEditing={true} />;
}
