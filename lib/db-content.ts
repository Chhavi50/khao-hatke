import { getCollection, isMongoConfigured, sanitizeMongoError, withTimeout } from "@/lib/mongodb";
import type { Deal, DishPriceComparison, MenuItem, Review } from "@/types";

export interface MongoPriceComparisonDoc extends DishPriceComparison {
  id: string;
  restaurantId: string;
  createdAt?: string;
  updatedAt?: string;
}

function stripMongoId<T extends Record<string, unknown>>(doc: T): Omit<T, "_id"> {
  const { _id: _ignored, ...rest } = doc;
  return rest;
}

export async function findMenuItemsByRestaurant(restaurantId: string): Promise<MenuItem[]> {
  if (!isMongoConfigured() || !restaurantId) return [];
  try {
    const col = await withTimeout(getCollection<MenuItem & Record<string, unknown>>("menu_items"), 3000);
    const docs = await col.find({ restaurantId }).sort({ category: 1, name: 1 }).toArray();
    return docs.map((d) => stripMongoId(d) as unknown as MenuItem);
  } catch (err) {
    console.error("[MongoDB] findMenuItemsByRestaurant failed:", sanitizeMongoError(err));
    if (process.env.NODE_ENV === "production") throw err;
    return [];
  }
}

export async function createMongoMenuItem(item: MenuItem): Promise<MenuItem> {
  const col = await withTimeout(getCollection<MenuItem>("menu_items"), 4000);
  await col.insertOne({ ...item });
  return item;
}

export async function deleteMongoMenuItem(id: string): Promise<boolean> {
  const col = await withTimeout(getCollection<MenuItem>("menu_items"), 4000);
  const res = await col.deleteOne({ id });
  return res.deletedCount > 0;
}

export async function findDealsFromMongo(): Promise<Deal[]> {
  if (!isMongoConfigured()) return [];
  try {
    const col = await withTimeout(getCollection<Deal & Record<string, unknown>>("deals"), 3000);
    const docs = await col.find({}).sort({ expiresAt: 1 }).toArray();
    return docs.map((d) => stripMongoId(d) as unknown as Deal);
  } catch (err) {
    console.error("[MongoDB] findDealsFromMongo failed:", sanitizeMongoError(err));
    if (process.env.NODE_ENV === "production") throw err;
    return [];
  }
}

export async function createMongoDeal(deal: Deal): Promise<Deal> {
  const col = await withTimeout(getCollection<Deal>("deals"), 4000);
  await col.insertOne({ ...deal });
  return deal;
}

export async function deleteMongoDeal(id: string): Promise<boolean> {
  const col = await withTimeout(getCollection<Deal>("deals"), 4000);
  const res = await col.deleteOne({ id });
  return res.deletedCount > 0;
}

export async function findPriceComparisonsByRestaurant(
  restaurantId: string
): Promise<DishPriceComparison[]> {
  if (!isMongoConfigured() || !restaurantId) return [];
  try {
    const col = await withTimeout(
      getCollection<MongoPriceComparisonDoc & Record<string, unknown>>("price_comparisons"),
      3000
    );
    const docs = await col.find({ restaurantId }).sort({ itemName: 1 }).toArray();
    return docs.map((d) => ({
      itemName: d.itemName,
      servingSize: d.servingSize,
      description: d.description,
      rows: d.rows || [],
    }));
  } catch (err) {
    console.error("[MongoDB] findPriceComparisonsByRestaurant failed:", sanitizeMongoError(err));
    if (process.env.NODE_ENV === "production") throw err;
    return [];
  }
}

export async function upsertMongoPriceComparison(doc: MongoPriceComparisonDoc): Promise<void> {
  const col = await withTimeout(getCollection<MongoPriceComparisonDoc>("price_comparisons"), 4000);
  await col.updateOne(
    { restaurantId: doc.restaurantId, itemName: doc.itemName },
    { $set: { ...doc, updatedAt: new Date().toISOString() }, $setOnInsert: { createdAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function deleteMongoPriceComparison(idOrItemName: string, restaurantId?: string): Promise<boolean> {
  const col = await withTimeout(getCollection<MongoPriceComparisonDoc>("price_comparisons"), 4000);
  const filter = restaurantId
    ? { $or: [{ id: idOrItemName }, { itemName: idOrItemName }], restaurantId }
    : { $or: [{ id: idOrItemName }, { itemName: idOrItemName }] };
  const res = await col.deleteOne(filter);
  return res.deletedCount > 0;
}

export async function findReviewsByRestaurant(restaurantId: string): Promise<Review[]> {
  if (!isMongoConfigured() || !restaurantId) return [];
  try {
    const col = await withTimeout(getCollection<Review & Record<string, unknown>>("reviews"), 3000);
    const docs = await col.find({ restaurantId }).sort({ date: -1 }).toArray();
    return docs.map((d) => stripMongoId(d) as unknown as Review);
  } catch (err) {
    console.error("[MongoDB] findReviewsByRestaurant failed:", sanitizeMongoError(err));
    if (process.env.NODE_ENV === "production") throw err;
    return [];
  }
}

export async function getContentCollectionCounts(): Promise<{
  menuItemsCount: number;
  dealsCount: number;
}> {
  const [menuCol, dealsCol] = await Promise.all([
    withTimeout(getCollection("menu_items"), 3000),
    withTimeout(getCollection("deals"), 3000),
  ]);
  const [menuItemsCount, dealsCount] = await Promise.all([
    menuCol.countDocuments(),
    dealsCol.countDocuments(),
  ]);
  return { menuItemsCount, dealsCount };
}
