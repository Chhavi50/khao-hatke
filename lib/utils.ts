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

/** Converts a price-for-two figure into a ₹ / ₹₹ / ₹₹₹ tier symbol. */
export function priceTier(priceForTwo: number) {
  if (priceForTwo < 400) return "₹";
  if (priceForTwo < 1000) return "₹₹";
  return "₹₹₹";
}
