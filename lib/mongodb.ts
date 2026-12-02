import { MongoClient, Db, Collection } from "mongodb";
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

export function getMongoUri(): string {
  return process.env.MONGODB_URI?.trim() || "";
}

export function getDbName(): string {
  return process.env.MONGODB_DB?.trim() || "khao_hatke";
}

export function isMongoConfigured(): boolean {
  return Boolean(getMongoUri().length > 0);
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
    throw new Error("MONGODB_URI is not defined in environment variables. Set MONGODB_URI in .env.local");
  }

  const clientOptions = {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  };

  if (process.env.NODE_ENV === "development") {
    if (!globalWithMongo._mongoClientPromise) {
      const client = new MongoClient(uri, clientOptions);
      globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
        // Reset cached promise on failure so next request can retry cleanly
        delete globalWithMongo._mongoClientPromise;
        const safeMessage = err?.message
          ? err.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/i, "mongodb+srv://***:***@")
          : String(err);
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
      const safeMessage = err?.message
        ? err.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/i, "mongodb+srv://***:***@")
        : String(err);
      console.error("[MongoDB Connection Error]:", safeMessage);
      throw new Error(`MongoDB connection failed: ${safeMessage}`);
    });
  }
  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await withTimeout(getMongoClient(), 5000, "MongoDB client connection timed out");
  return client.db(getDbName());
}

export async function getRestaurantsCollection(): Promise<Collection<Restaurant>> {
  const db = await getMongoDb();
  const collection = db.collection<Restaurant>("restaurants");

  // Ensure indexes once per process lifetime in the background without blocking
  if (!globalWithMongo._indexesCreated) {
    globalWithMongo._indexesCreated = true;
    Promise.all([
      collection.createIndex({ id: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ slug: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ city: 1 }),
      collection.createIndex({ published: 1, active: 1 }),
      collection.createIndex({ published: 1, active: 1, rating: -1, createdAt: -1 }),
      collection.createIndex({ name: 1, city: 1, address: 1 }),
    ]).catch((idxErr) => {
      console.warn("[MongoDB] Index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}
