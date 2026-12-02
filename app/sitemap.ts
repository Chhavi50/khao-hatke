import type { MetadataRoute } from "next";
import { getPublishedRestaurants } from "@/lib/db/restaurants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://khaohatke.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/restaurants`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/deals`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/compare`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const restaurants = await getPublishedRestaurants({ limit: 200 });
    const restaurantRoutes: MetadataRoute.Sitemap = restaurants.map((r) => ({
      url: `${baseUrl}/restaurants/${r.slug || r.id}`,
      lastModified: r.updatedAt ? new Date(r.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticRoutes, ...restaurantRoutes];
  } catch {
    return staticRoutes;
  }
}
