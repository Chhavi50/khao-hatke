import { MongoClient, Db, Collection, Document } from "mongodb";
import type { Restaurant } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("lib/mongodb.ts must only be used on the server.");
}

interface MongoGlobal {
  _mongoClientPromise?: Promise<MongoClient>;
  _indexesCreated?: boolean;
}

const globalWithMongo = global as typeof globalThis & MongoGlobal;

let clientPromise: Promise<MongoClient> | null = null;

export function sanitizeMongoError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/mongodb(\+srv)?:\/\/[^@]+@/gi, "mongodb+srv://***:***@");
}

export function getMongoUri(): string {
  return process.env.MONGODB_URI?.trim() || "";
}

export function getDbName(): string {
  return process.env.MONGODB_DB?.trim() || "khao_hatke";
}

export function isMongoConfigured(): boolean {
  const uri = getMongoUri();
  return uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://");
}

/**
 * Runs a promise with a strict timeout in milliseconds.
 * Prevents DNS or network hangs from blocking HTTP requests.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms = 5000,
  fallbackMessage = "Operation timed out"
): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(fallbackMessage)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables.");
  }
  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");
  }

  const clientOptions = {
    maxPoolSize: 10,
    minPoolSize: 1,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    retryWrites: true,
  };

  if (process.env.NODE_ENV === "development") {
    if (!globalWithMongo._mongoClientPromise) {
      const client = new MongoClient(uri, clientOptions);
      globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
        delete globalWithMongo._mongoClientPromise;
        const safeMessage = sanitizeMongoError(err);
        console.error("[MongoDB Development Connection Error]:", safeMessage);
        throw new Error(`MongoDB connection failed: ${safeMessage}`);
      });
    }
    return globalWithMongo._mongoClientPromise;
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, clientOptions);
    clientPromise = client.connect().catch((err) => {
      clientPromise = null;
      const safeMessage = sanitizeMongoError(err);
      console.error("[MongoDB Connection Error]:", safeMessage);
      throw new Error(`MongoDB connection failed: ${safeMessage}`);
    });
  }
  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await withTimeout(getMongoClient(), 8500, "MongoDB client connection timed out");
  return client.db(getDbName());
}

export async function getCollection<T extends Document>(name: string): Promise<Collection<T>> {
  const db = await getMongoDb();
  return db.collection<T>(name);
}

export async function getRestaurantsCollection(): Promise<Collection<Restaurant>> {
  const db = await getMongoDb();
  const collection = db.collection<Restaurant>("restaurants");

  if (!globalWithMongo._indexesCreated) {
    globalWithMongo._indexesCreated = true;
    Promise.all([
      collection.createIndex({ id: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ slug: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ city: 1 }),
      collection.createIndex({ category: 1 }),
      collection.createIndex({ cuisines: 1 }),
      collection.createIndex({ published: 1, active: 1, rating: -1, createdAt: -1 }),
      collection.createIndex({ published: 1, active: 1, priceForTwo: 1 }),
      collection.createIndex({ published: 1, active: 1, reviewCount: -1 }),
      collection.createIndex({ name: 1, city: 1, address: 1, locality: 1 }),
      db.collection("menu_items").createIndex({ id: 1 }, { unique: true, sparse: true }),
      db.collection("menu_items").createIndex({ restaurantId: 1, category: 1 }),
      db.collection("menu_items").createIndex({ name: 1 }),
      db.collection("deals").createIndex({ id: 1 }, { unique: true, sparse: true }),
      db.collection("deals").createIndex({ restaurantId: 1 }),
      db.collection("price_comparisons").createIndex({ restaurantId: 1, itemName: 1 }),
      db.collection("reviews").createIndex({ id: 1 }, { unique: true, sparse: true }),
      db.collection("reviews").createIndex({ restaurantId: 1, date: -1 }),
    ]).catch((idxErr) => {
      console.warn("[MongoDB] Index setup warning:", sanitizeMongoError(idxErr));
    });
  }

  return collection;
}
