import type { Deal } from "@/types";

/**
 * DEMO DEALS ONLY. Titles, prices, platforms and expiry dates are
 * illustrative placeholders for building and testing the Deals UI — not
 * real Swiggy/Zomato offers. Wire this up to real partner data once
 * legitimate integrations exist (see PHASE 6 of the product spec).
 */
export const deals: Deal[] = [
  {
    id: "d1",
    restaurantId: "r1",
    title: "Save ₹30 on cappuccino, direct order",
    platform: "Direct",
    originalPrice: 210,
    currentPrice: 180,
    expiresAt: "2026-08-31",
  },
  {
    id: "d2",
    restaurantId: "r1",
    title: "20% off on avocado toast",
    platform: "Platform B",
    originalPrice: 320,
    currentPrice: 256,
    expiresAt: "2026-08-18",
  },
  {
    id: "d3",
    restaurantId: "r2",
    title: "20% off on thalis",
    platform: "Platform A",
    originalPrice: 999,
    currentPrice: 799,
    expiresAt: "2026-09-05",
  },
  {
    id: "d4",
    restaurantId: "r2",
    title: "Flat ₹100 off on orders above ₹600",
    platform: "Direct",
    originalPrice: 700,
    currentPrice: 600,
    expiresAt: "2026-08-14",
  },
  {
    id: "d5",
    restaurantId: "r3",
    title: "Buy 1 Get 1 on weekday pizzas",
    platform: "Platform B",
    originalPrice: 349,
    currentPrice: 249,
    expiresAt: "2026-08-13",
  },
  {
    id: "d6",
    restaurantId: "r4",
    title: "Loyalty card: 6th coffee free",
    platform: "Direct",
    originalPrice: 180,
    currentPrice: 160,
    expiresAt: "2026-09-12",
  },
  {
    id: "d7",
    restaurantId: "r4",
    title: "15% off on all desserts",
    platform: "Platform A",
    originalPrice: 140,
    currentPrice: 119,
    expiresAt: "2026-08-20",
  },
  {
    id: "d8",
    restaurantId: "r5",
    title: "Free dessert with mains for two",
    platform: "Direct",
    originalPrice: 1799,
    currentPrice: 1499,
    expiresAt: "2026-08-25",
  },
  {
    id: "d9",
    restaurantId: "r6",
    title: "Free add-on with any bowl",
    platform: "Platform B",
    originalPrice: 260,
    currentPrice: 220,
    expiresAt: "2026-08-16",
  },
  {
    id: "d10",
    restaurantId: "r6",
    title: "10% off on cold-pressed juices",
    platform: "Direct",
    originalPrice: 180,
    currentPrice: 162,
    expiresAt: "2026-09-01",
  },
];
