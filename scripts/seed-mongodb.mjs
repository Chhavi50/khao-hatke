import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function runSeed() {
  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "khao-hatke";
  const isDryRun = process.argv.includes("--dry-run");

  if (!uri) {
    console.error("❌ MONGODB_URI is not set in .env.local");
    process.exit(1);
  }

  console.log(`🚀 Seeding restaurant data to MongoDB ("${dbName}")... Mode: ${isDryRun ? "DRY-RUN" : "LIVE"}`);

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(dbName);
  const collection = db.collection("restaurants");

  // Load static restaurants
  const restaurantsModule = await import("../data/restaurants.ts");
  const seedList = restaurantsModule.restaurants || [];

  console.log(`📋 Found ${seedList.length} restaurants to seed.`);

  let inserted = 0;
  let updated = 0;
  const now = new Date().toISOString();

  for (const item of seedList) {
    if (isDryRun) {
      console.log(`[DRY-RUN] Would upsert "${item.name}" (${item.slug})`);
      continue;
    }

    const existing = await collection.findOne({
      $or: [{ id: item.id }, { slug: item.slug }],
    });

    if (existing) {
      await collection.updateOne(
        { _id: existing._id },
        {
          $set: {
            ...item,
            updatedAt: now,
          },
        }
      );
      updated++;
    } else {
      await collection.insertOne({
        ...item,
        published: true,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
      inserted++;
    }
  }

  console.log(`✅ Seeding complete! Inserted: ${inserted}, Updated: ${updated}`);
  await client.close();
}

runSeed().catch((err) => {
  console.error("❌ Seeding failed:", err.message);
  process.exit(1);
});
