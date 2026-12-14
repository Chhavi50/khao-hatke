import { MongoClient, Db, Collection } from "mongodb";
import type { Restaurant } from "@/types";
import type {
  UserDocument,
  OtpVerificationDocument,
  FavoriteDocument,
  DealDocument,
} from "@/types/auth";

if (typeof window !== "undefined") {
  throw new Error("lib/mongodb.ts must only be used on the server.");
}

interface MongoGlobal {
  _mongoClientPromise?: Promise<MongoClient>;
  _restaurantIndexesCreated?: boolean;
  _userIndexesCreated?: boolean;
  _otpIndexesCreated?: boolean;
  _favoriteIndexesCreated?: boolean;
  _dealIndexesCreated?: boolean;
}

const globalWithMongo = global as typeof globalThis & MongoGlobal;

let clientPromise: Promise<MongoClient> | null = null;

export const MONGODB_COLLECTION_TIMEOUT_MS = 15_000;

export function getMongoUri(): string {
  return process.env.MONGODB_URI?.trim() || "";
}

export function getDbName(): string {
  return process.env.MONGODB_DB?.trim() || "khao-hatke";
}

export function isMongoConfigured(): boolean {
  const uri = getMongoUri();
  return Boolean(
    uri.length > 0 &&
      !uri.includes("<username>") &&
      !uri.includes("<password>") &&
      !uri.includes("<cluster>")
  );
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

function sanitizeMongoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/mongodb(\+srv)?:\/\/[^@]+@/i, "mongodb+srv://***:***@");
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables. Set MONGODB_URI in .env.local");
  }

  const clientOptions = {
    maxPoolSize: 10,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    socketTimeoutMS: 20_000,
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
  const client = await withTimeout(getMongoClient(), 12_000, "MongoDB client connection timed out");
  return client.db(getDbName());
}

export async function getRestaurantsCollection(): Promise<Collection<Restaurant>> {
  const db = await getMongoDb();
  const collection = db.collection<Restaurant>("restaurants");

  if (!globalWithMongo._restaurantIndexesCreated) {
    globalWithMongo._restaurantIndexesCreated = true;
    Promise.all([
      collection.createIndex({ slug: 1 }, { unique: true, sparse: true }),
      collection.createIndex({ city: 1 }),
      collection.createIndex({ published: 1, active: 1 }),
      collection.createIndex({ name: 1, city: 1, address: 1 }),
    ]).catch((idxErr) => {
      console.warn("[MongoDB] Restaurant index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}

export async function getUsersCollection(): Promise<Collection<UserDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<UserDocument>("users");

  if (!globalWithMongo._userIndexesCreated) {
    globalWithMongo._userIndexesCreated = true;
    await Promise.all([
      collection.createIndex({ email: 1 }, { unique: true }),
      collection.createIndex({ id: 1 }, { unique: true }),
    ]).catch((idxErr) => {
      globalWithMongo._userIndexesCreated = false;
      console.warn("[MongoDB] User index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}

export async function getOtpVerificationsCollection(): Promise<Collection<OtpVerificationDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<OtpVerificationDocument>("otp_verifications");

  if (!globalWithMongo._otpIndexesCreated) {
    globalWithMongo._otpIndexesCreated = true;
    await Promise.all([
      collection.createIndex({ email: 1, purpose: 1, createdAt: -1 }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((idxErr) => {
      globalWithMongo._otpIndexesCreated = false;
      console.warn("[MongoDB] OTP index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}

export async function getFavoritesCollection(): Promise<Collection<FavoriteDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<FavoriteDocument>("favorites");

  if (!globalWithMongo._favoriteIndexesCreated) {
    globalWithMongo._favoriteIndexesCreated = true;
    await Promise.all([
      collection.createIndex({ userId: 1, restaurantId: 1 }, { unique: true }),
      collection.createIndex({ userId: 1, createdAt: -1 }),
    ]).catch((idxErr) => {
      globalWithMongo._favoriteIndexesCreated = false;
      console.warn("[MongoDB] Favorites index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}

export async function getDealsCollection(): Promise<Collection<DealDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<DealDocument>("deals");

  if (!globalWithMongo._dealIndexesCreated) {
    globalWithMongo._dealIndexesCreated = true;
    await Promise.all([
      collection.createIndex({ id: 1 }, { unique: true }),
      collection.createIndex({ restaurantId: 1, active: 1 }),
    ]).catch((idxErr) => {
      globalWithMongo._dealIndexesCreated = false;
      console.warn("[MongoDB] Deals index setup warning:", (idxErr as Error).message);
    });
  }

  return collection;
}
