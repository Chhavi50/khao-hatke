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

/** Returns the positive savings between a listed price and best price, or 0 if unavailable. */
export function getListedSavings(
  listedPrice: number | null | undefined,
  bestPrice: number | null | undefined
): number {
  if (
    typeof listedPrice === "number" &&
    typeof bestPrice === "number" &&
    listedPrice > bestPrice
  ) {
    return listedPrice - bestPrice;
  }
  return 0;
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

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

/**
 * Promisified wrapper around browser navigator.geolocation.getCurrentPosition().
 * Constructs a native Promise, avoids accessing browser APIs during SSR, and rejects
 * with structured errors for permission denial, timeout, or lack of device support.
 */
export function getCurrentCoordinates(
  options: GeolocationOptions = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("GEOLOCATION_UNSUPPORTED"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        const err = new Error(error.message);
        (err as Error & { code: number }).code = error.code;
        reject(err);
      },
      options
    );
  });
}
