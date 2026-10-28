import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load .env.local
function loadEnvLocal() {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local file not found in project root.');
  }

  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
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
  const isDryRun = process.argv.includes('--dry-run');

  console.log('----------------------------------------------------');
  console.log(`🍛 Khao Hatke — MongoDB Atlas Restaurant Seed Script`);
  console.log(`Mode: ${isDryRun ? '🔍 DRY RUN (Preview only - no writes)' : '🚀 LIVE WRITE'}`);
  console.log('----------------------------------------------------');

  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || 'khao-hatke';

  if (!uri) {
    console.error('❌ MONGODB_URI is not set in .env.local');
    process.exit(1);
  }

  // Dynamically import demo restaurants
  // We can read rawRestaurants data from data/restaurants.ts
  const dataFilePath = path.join(rootDir, 'data', 'restaurants.ts');
  const fileContent = fs.readFileSync(dataFilePath, 'utf8');

  // Parse rawRestaurants array using regex / JSON evaluation
  const startMatch = fileContent.match(/const rawRestaurants: Restaurant\[\] = (\[[\s\S]*?\n\];)/);
  if (!startMatch) {
    console.error('❌ Could not locate rawRestaurants array in data/restaurants.ts');
    process.exit(1);
  }

  let rawList;
  try {
    // Evaluates the array safely
    rawList = eval(`(${startMatch[1].replace(/;\s*$/, '')})`);
  } catch (err) {
    console.error('❌ Failed to evaluate demo restaurants array:', err.message);
    process.exit(1);
  }

  console.log(`📦 Loaded ${rawList.length} demo restaurants from data/restaurants.ts`);

  let client;
  try {
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
    await client.connect();
    console.log(`✅ Connected to Atlas database: "${dbName}"`);
  } catch (err) {
    console.error('❌ Connection error:', err.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/i, 'mongodb+srv://***:***@'));
    process.exit(1);
  }

  const db = client.db(dbName);
  const collection = db.collection('restaurants');

  // Create indexes
  if (!isDryRun) {
    await collection.createIndex({ slug: 1 }, { unique: true, sparse: true });
    await collection.createIndex({ city: 1 });
    await collection.createIndex({ published: 1, active: 1 });
    console.log('⚡ Verified MongoDB indexes: { slug: 1 }, { city: 1 }, { published: 1, active: 1 }');
  }

  const results = {
    total: rawList.length,
    inserted: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
  };

  const now = new Date().toISOString();

  for (const item of rawList) {
    try {
      const existing = await collection.findOne({
        $or: [{ slug: item.slug }, { id: item.id }],
      });

      if (isDryRun) {
        if (existing) {
          console.log(`[DRY RUN] Would SKIP/UPDATE existing: "${item.name}" (${item.slug})`);
          results.skipped += 1;
        } else {
          console.log(`[DRY RUN] Would INSERT: "${item.name}" (${item.slug}) in ${item.city}`);
          results.inserted += 1;
        }
        continue;
      }

      if (existing) {
        // Idempotent: Keep user's published and active settings, only update baseline fields if missing
        await collection.updateOne(
          { _id: existing._id },
          {
            $set: {
              updatedAt: now,
              name: item.name,
              category: item.category,
              cuisines: item.cuisines,
              city: item.city,
              address: item.address,
              image: item.image,
              images: item.images,
              priceForTwo: item.priceForTwo,
              rating: item.rating,
              reviewCount: item.reviewCount,
              openingHours: item.openingHours,
            },
            $setOnInsert: {
              published: true,
              active: true,
              createdAt: now,
            },
          }
        );
        results.updated += 1;
        console.log(`🔄 Updated: "${item.name}" (${item.slug})`);
      } else {
        const docToInsert = {
          ...item,
          published: true,
          active: true,
          listingSource: 'curated_demo',
          pricingSource: 'demo_simulated',
          reviewsSource: 'demo',
          createdAt: now,
          updatedAt: now,
        };
        await collection.insertOne(docToInsert);
        results.inserted += 1;
        console.log(`➕ Inserted: "${item.name}" (${item.slug}) in ${item.city}`);
      }
    } catch (itemErr) {
      console.error(`❌ Error processing "${item.name}":`, itemErr.message);
      results.failed += 1;
    }
  }

  await client.close();

  console.log('\n================ Migration Summary ================');
  console.log(`Total Records:    ${results.total}`);
  console.log(`Inserted (New):   ${results.inserted}`);
  console.log(`Updated:          ${results.updated}`);
  console.log(`Skipped:          ${results.skipped}`);
  console.log(`Failed:           ${results.failed}`);
  console.log('===================================================\n');
}

runSeed();
