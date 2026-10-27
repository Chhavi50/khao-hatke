import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats a number as Indian Rupees, e.g. 1250 -> "₹1,250" */
export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Converts a price-for-two figure into a ₹ / ₹₹ / ₹₹₹ tier symbol or unlisted label. */
export function priceTier(priceForTwo: number | null | undefined): string {
  if (priceForTwo === null || priceForTwo === undefined || !Number.isFinite(priceForTwo) || priceForTwo <= 0) {
    return "Price unlisted";
  }
  if (priceForTwo < 400) return "₹ (Budget)";
  if (priceForTwo < 1000) return "₹₹ (Moderate)";
  return "₹₹₹ (Upscale)";
}

/** Calculates spherical distance between two coordinates in kilometers using Haversine formula. */
export function calculateHaversineDistance(
  coord1: { lat: number; lng: number },
  coord2: { lat: number; lng: number }
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
