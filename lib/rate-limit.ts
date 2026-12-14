import { getMongoDb, isMongoConfigured, withTimeout } from "@/lib/mongodb";

// In-memory fallback map when MongoDB is unavailable
const loginAttempts = new Map<string, { count: number; lockUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
let rateLimitIndexCreated = false;

interface LoginAttemptDoc {
  ip: string;
  count: number;
  lockUntil: number;
  expiresAt: Date;
}

async function getRateLimitCollection() {
  const db = await getMongoDb();
  const collection = db.collection<LoginAttemptDoc>("login_attempts");
  if (!rateLimitIndexCreated) {
    rateLimitIndexCreated = true;
    Promise.all([
      collection.createIndex({ ip: 1 }, { unique: true }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((err) => {
      console.warn("[MongoDB] Rate-limit index warning:", (err as Error).message);
    });
  }
  return collection;
}

export async function checkRateLimit(
  ip: string
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const now = Date.now();

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRateLimitCollection(), 2000);
      const record = await collection.findOne({ ip });
      if (!record) return { allowed: true };

      if (record.lockUntil > now) {
        const retryAfterSeconds = Math.ceil((record.lockUntil - now) / 1000);
        return { allowed: false, retryAfterSeconds };
      }

      if (record.lockUntil <= now && record.count >= MAX_ATTEMPTS) {
        await collection.deleteOne({ ip });
      }
      return { allowed: true };
    } catch {
      // Fall back to in-memory check if DB is temporarily unreachable
    }
  }

  const record = loginAttempts.get(ip);
  if (!record) return { allowed: true };

  if (record.lockUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockUntil - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  if (record.lockUntil <= now && record.count >= MAX_ATTEMPTS) {
    loginAttempts.delete(ip);
  }

  return { allowed: true };
}

export async function recordFailedLogin(ip: string): Promise<void> {
  const now = Date.now();

  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRateLimitCollection(), 2000);
      const expiresAt = new Date(now + LOCKOUT_MS);
      const updated = await collection.findOneAndUpdate(
        { ip },
        {
          $inc: { count: 1 },
          $set: { expiresAt },
          $setOnInsert: { ip, lockUntil: 0 },
        },
        { upsert: true, returnDocument: "after" }
      );
      if (
        updated &&
        updated.count >= MAX_ATTEMPTS &&
        (!updated.lockUntil || updated.lockUntil <= now)
      ) {
        await collection.updateOne({ ip }, { $set: { lockUntil: now + LOCKOUT_MS } });
      }
      return;
    } catch {
      // Fall back to in-memory tracking
    }
  }

  const record = loginAttempts.get(ip) || { count: 0, lockUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.lockUntil = now + LOCKOUT_MS;
  }
  loginAttempts.set(ip, record);
}

export async function resetLoginAttempts(ip: string): Promise<void> {
  if (isMongoConfigured()) {
    try {
      const collection = await withTimeout(getRateLimitCollection(), 2000);
      await collection.deleteOne({ ip });
    } catch {
      // Ignore fallback cleanup error
    }
  }
  loginAttempts.delete(ip);
}
