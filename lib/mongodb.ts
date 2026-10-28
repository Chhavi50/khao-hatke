import { MongoClient, Db, Collection } from "mongodb";
import type { Restaurant } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("lib/mongodb.ts must only be used on the server.");
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "khao-hatke";

interface MongoGlobal {
  _mongoClientPromise?: Promise<MongoClient>;
  _indexesCreated?: boolean;
}

const globalWithMongo = global as typeof globalThis & MongoGlobal;

let clientPromise: Promise<MongoClient> | null = null;

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

/**
 * Runs a promise with a strict timeout in milliseconds.
 * Prevents DNS or network hangs from blocking HTTP requests.
 */
export async function withTimeout<T>(promise: Promise<T>, ms = 2500, fallbackMessage = "Operation timed out"): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(fallbackMessage)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables.");
  }

  const clientOptions = {
    serverSelectionTimeoutMS: 2000,
    connectTimeoutMS: 2000,
  };

  if (process.env.NODE_ENV === "development") {
    if (!globalWithMongo._mongoClientPromise) {
      const client = new MongoClient(uri, clientOptions);
      globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
        // Reset cached promise on failure so next request can retry cleanly
        delete globalWithMongo._mongoClientPromise;
        throw err;
      });
    }
    return globalWithMongo._mongoClientPromise;
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, clientOptions);
    clientPromise = client.connect().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await withTimeout(getMongoClient(), 2500, "MongoDB client connection timed out");
  return client.db(dbName);
}

export async function getRestaurantsCollection(): Promise<Collection<Restaurant>> {
  const db = await getMongoDb();
  const collection = db.collection<Restaurant>("restaurants");

  // Ensure indexes once per process lifetime in the background without blocking
  if (!globalWithMongo._indexesCreated) {
    globalWithMongo._indexesCreated = true;
    Promise.all([
      collection.createIndex({ slug: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ city: 1 }),
      collection.createIndex({ published: 1, active: 1 }),
      collection.createIndex({ name: 1, city: 1, address: 1 }),
    ]).catch((idxErr) => {
      console.warn("[MongoDB] Index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}
