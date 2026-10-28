import { RestaurantForm } from "@/components/admin/restaurant-form";

export const dynamic = "force-dynamic";

export default function NewRestaurantPage() {
  return <RestaurantForm isEditing={false} />;
}
