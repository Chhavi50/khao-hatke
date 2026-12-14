import {
  getCollection,
  getRestaurantsCollection,
  isMongoConfigured,
  sanitizeMongoError,
  withTimeout,
} from "@/lib/mongodb";
import { deals as demoDeals } from "@/data/deals";
import { restaurants as demoRestaurants } from "@/data/restaurants";
import type { Deal, DealPriceSource } from "@/types";

let dealsIndexCreated = false;

export class DealValidationError extends Error {
  constructor(message: string, readonly status: number = 400) {
    super(message);
    this.name = "DealValidationError";
  }
}

async function getDealsCollection() {
  const col = await withTimeout(getCollection<Deal & Record<string, unknown>>("deals"), 4000);
  if (!dealsIndexCreated) {
    dealsIndexCreated = true;
    Promise.all([
      col.createIndex({ id: 1 }, { unique: true, sparse: true }),
      col.createIndex({ restaurantId: 1 }),
      col.createIndex({ published: 1, active: 1, expiresAt: 1 }),
    ]).catch((err) => {
      console.warn("[MongoDB] Deals index warning:", sanitizeMongoError(err));
    });
  }
  return col;
}

function cleanDealDoc(doc: Record<string, unknown>): Deal {
  const { _id, ...rest } = doc;
  return {
    ...(rest as unknown as Deal),
    id: (rest.id as string) || String(_id),
    published: rest.published !== undefined ? Boolean(rest.published) : true,
    active: rest.active !== undefined ? Boolean(rest.active) : true,
    archived: Boolean(rest.archived),
    archivedAt: typeof rest.archivedAt === "string" ? rest.archivedAt : undefined,
    priceSource: (rest.priceSource as DealPriceSource) || "estimated",
  };
}

function shouldAllowDemoFallback(): boolean {
  return !isMongoConfigured() || process.env.NODE_ENV !== "production";
}

async function assertRestaurantExists(restaurantId: string): Promise<void> {
  if (!restaurantId || !restaurantId.trim()) {
    throw new DealValidationError("Associated restaurant is required.");
  }
  if (isMongoConfigured()) {
    const restCol = await withTimeout(getRestaurantsCollection(), 3000);
    const found = await restCol.findOne({ $or: [{ id: restaurantId }, { slug: restaurantId }] });
    if (found) return;
  }
  if (shouldAllowDemoFallback()) {
    const demo = demoRestaurants.find((r) => r.id === restaurantId || r.slug === restaurantId);
    if (demo) return;
  }
  throw new DealValidationError("Selected restaurant was not found in database.", 404);
}

export interface DealPayloadInput {
  restaurantId?: unknown;
  title?: unknown;
  description?: unknown;
  platform?: unknown;
  originalPrice?: unknown;
  currentPrice?: unknown;
  startsAt?: unknown;
  expiresAt?: unknown;
  couponCode?: unknown;
  terms?: unknown;
  published?: unknown;
  active?: unknown;
  priceSource?: unknown;
}

export function validateDealPricing(originalPrice: number, currentPrice: number): void {
  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    throw new DealValidationError("Original price must be a positive number greater than 0.");
  }
  if (!Number.isFinite(currentPrice) || currentPrice < 0) {
    throw new DealValidationError("Deal price must be 0 or greater.");
  }
  if (currentPrice >= originalPrice) {
    throw new DealValidationError("Deal price must be strictly lower than original price to offer a valid discount.");
  }
}

export function validateDealDates(expiresAt: string, startsAt?: string): { startsAt?: string; expiresAt: string } {
  const expDate = new Date(expiresAt);
  if (!expiresAt || Number.isNaN(expDate.getTime())) {
    throw new DealValidationError("A valid expiry date is required.");
  }

  let normalizedStart: string | undefined;
  if (startsAt && startsAt.trim().length > 0) {
    const startDate = new Date(startsAt);
    if (Number.isNaN(startDate.getTime())) {
      throw new DealValidationError("Start date is invalid.");
    }
    if (expDate.getTime() <= startDate.getTime()) {
      throw new DealValidationError("Expiry date must be after the start date.");
    }
    normalizedStart = startDate.toISOString();
  }

  return { startsAt: normalizedStart, expiresAt: expDate.toISOString() };
}

function normalizePriceSource(raw: unknown): DealPriceSource {
  if (raw === "verified" || raw === "estimated" || raw === "demo_simulated") {
    return raw;
  }
  return "estimated";
}

export async function findPublicDeals(
  options: { includeExpired?: boolean; restaurantIds?: string[] } = {}
): Promise<Deal[]> {
  const { includeExpired = false, restaurantIds } = options;
  const scopedIds = restaurantIds
    ? Array.from(new Set(restaurantIds.map((id) => id.trim()).filter(Boolean)))
    : null;
  if (scopedIds && scopedIds.length === 0) return [];
  const nowIso = new Date().toISOString();

  if (isMongoConfigured()) {
    try {
      const col = await getDealsCollection();
      const filter: Record<string, unknown> = {
        published: { $ne: false },
        active: { $ne: false },
        archived: { $ne: true },
      };

      if (scopedIds) {
        filter.restaurantId = { $in: scopedIds };
      }

      if (!includeExpired) {
        filter.expiresAt = { $gt: nowIso };
      }

      const docs = await col.find(filter).sort({ expiresAt: 1 }).toArray();
      const mapped = docs
        .map((d) => cleanDealDoc(d))
        .filter((d) => {
          if (d.startsAt) {
            const startMs = new Date(d.startsAt).getTime();
            if (!Number.isNaN(startMs) && startMs > Date.now()) return false;
          }
          return true;
        });

      if (mapped.length > 0 || !shouldAllowDemoFallback()) {
        return mapped;
      }
    } catch (err) {
      console.error("[MongoDB] findPublicDeals failed:", sanitizeMongoError(err));
      if (!shouldAllowDemoFallback()) throw err;
    }
  }

  if (!shouldAllowDemoFallback()) return [];

  const nowMs = Date.now();
  return demoDeals.filter((d) => {
    if (scopedIds && !scopedIds.includes(d.restaurantId)) return false;
    if (!includeExpired && d.expiresAt) {
      const exp = new Date(d.expiresAt).getTime();
      if (!Number.isNaN(exp) && exp <= nowMs) return false;
    }
    return true;
  });
}

export async function getAllAdminDeals(): Promise<Deal[]> {
  if (isMongoConfigured()) {
    try {
      const col = await getDealsCollection();
      const docs = await col.find({}).sort({ updatedAt: -1, expiresAt: 1 }).toArray();
      return docs.map((d) => cleanDealDoc(d));
    } catch (err) {
      console.error("[MongoDB] getAllAdminDeals failed:", sanitizeMongoError(err));
      if (!shouldAllowDemoFallback()) throw err;
    }
  }

  if (!shouldAllowDemoFallback()) return [];
  return demoDeals.map((d) => ({ ...d, published: true, active: true, priceSource: "demo_simulated" as const }));
}

export async function findDealById(id: string): Promise<Deal | null> {
  if (!id) return null;
  if (isMongoConfigured()) {
    const col = await getDealsCollection();
    const doc = await col.findOne({ id });
    if (doc) return cleanDealDoc(doc);
    if (!shouldAllowDemoFallback()) return null;
  }
  const demo = demoDeals.find((d) => d.id === id);
  return demo ? { ...demo, published: true, active: true, priceSource: "demo_simulated" } : null;
}

export async function createAdminDeal(input: DealPayloadInput): Promise<Deal> {
  const restaurantId = typeof input.restaurantId === "string" ? input.restaurantId.trim() : "";
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const platform = typeof input.platform === "string" && input.platform.trim() ? input.platform.trim() : "Direct";

  if (!title || title.length < 3) {
    throw new DealValidationError("Deal title must be at least 3 characters.");
  }

  await assertRestaurantExists(restaurantId);

  const originalPrice = Number(input.originalPrice);
  const currentPrice = Number(input.currentPrice);
  validateDealPricing(originalPrice, currentPrice);

  const rawExpires = typeof input.expiresAt === "string" ? input.expiresAt : "";
  const rawStarts = typeof input.startsAt === "string" ? input.startsAt : undefined;
  const { startsAt, expiresAt } = validateDealDates(rawExpires, rawStarts);

  const now = new Date().toISOString();
  const deal: Deal = {
    id: `d_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    restaurantId,
    title,
    description: typeof input.description === "string" ? input.description.trim() || undefined : undefined,
    platform,
    originalPrice,
    currentPrice,
    startsAt,
    expiresAt,
    couponCode: typeof input.couponCode === "string" ? input.couponCode.trim().toUpperCase() || undefined : undefined,
    terms: typeof input.terms === "string" ? input.terms.trim() || undefined : undefined,
    published: input.published !== undefined ? Boolean(input.published) : true,
    active: input.active !== undefined ? Boolean(input.active) : true,
    archived: false,
    priceSource: normalizePriceSource(input.priceSource),
    createdAt: now,
    updatedAt: now,
  };

  const col = await getDealsCollection();
  await col.insertOne({ ...deal });
  return deal;
}

export async function updateAdminDeal(id: string, input: DealPayloadInput): Promise<Deal | null> {
  const col = await getDealsCollection();
  const existing = await col.findOne({ id });
  if (!existing) return null;

  const current = cleanDealDoc(existing);
  const updates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (input.restaurantId !== undefined) {
    const restaurantId = typeof input.restaurantId === "string" ? input.restaurantId.trim() : "";
    await assertRestaurantExists(restaurantId);
    updates.restaurantId = restaurantId;
  }

  if (input.title !== undefined) {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (title.length < 3) throw new DealValidationError("Deal title must be at least 3 characters.");
    updates.title = title;
  }

  if (input.description !== undefined) {
    updates.description = typeof input.description === "string" ? input.description.trim() || undefined : undefined;
  }

  if (input.platform !== undefined) {
    const platform = typeof input.platform === "string" ? input.platform.trim() : "";
    if (!platform) throw new DealValidationError("Platform cannot be empty.");
    updates.platform = platform;
  }

  const nextOriginal = input.originalPrice !== undefined ? Number(input.originalPrice) : current.originalPrice;
  const nextCurrent = input.currentPrice !== undefined ? Number(input.currentPrice) : current.currentPrice;
  if (input.originalPrice !== undefined || input.currentPrice !== undefined) {
    validateDealPricing(nextOriginal, nextCurrent);
    updates.originalPrice = nextOriginal;
    updates.currentPrice = nextCurrent;
  }

  const nextExpires = input.expiresAt !== undefined ? String(input.expiresAt) : current.expiresAt;
  const nextStarts = input.startsAt !== undefined ? (input.startsAt ? String(input.startsAt) : undefined) : current.startsAt;
  if (input.expiresAt !== undefined || input.startsAt !== undefined) {
    const validatedDates = validateDealDates(nextExpires, nextStarts);
    updates.expiresAt = validatedDates.expiresAt;
    updates.startsAt = validatedDates.startsAt;
  }

  if (input.couponCode !== undefined) {
    updates.couponCode = typeof input.couponCode === "string" ? input.couponCode.trim().toUpperCase() || undefined : undefined;
  }
  if (input.terms !== undefined) {
    updates.terms = typeof input.terms === "string" ? input.terms.trim() || undefined : undefined;
  }
  if (input.published !== undefined) updates.published = Boolean(input.published);
  if (input.active !== undefined) updates.active = Boolean(input.active);
  if (input.priceSource !== undefined) updates.priceSource = normalizePriceSource(input.priceSource);

  await col.updateOne({ id }, { $set: updates });
  const updated = await col.findOne({ id });
  return updated ? cleanDealDoc(updated) : null;
}

export async function archiveAdminDeal(id: string): Promise<Deal | null> {
  const col = await getDealsCollection();
  const existing = await col.findOne({ id });
  if (!existing) return null;

  if (existing.archived === true) {
    return cleanDealDoc(existing);
  }

  const now = new Date().toISOString();
  await col.updateOne(
    { id },
    {
      $set: {
        archived: true,
        archivedAt: now,
        published: false,
        active: false,
        updatedAt: now,
      },
    }
  );
  const updated = await col.findOne({ id });
  return updated ? cleanDealDoc(updated) : null;
}

export async function deleteAdminDeal(id: string): Promise<boolean> {
  const archived = await archiveAdminDeal(id);
  return Boolean(archived);
}
