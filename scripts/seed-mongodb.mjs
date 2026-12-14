import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export function sanitizeMongoError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  return msg
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://***:***@')
    .replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, 'mongodb://***');
}

export function validateLocalMongoUri(uri) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('MONGODB_URI is not set. Seeding requires a local mongodb://localhost or mongodb://127.0.0.1 URI.');
  }

  const trimmed = uri.trim();
  if (/^mongodb\+srv:\/\//i.test(trimmed)) {
    throw new Error('Refusing to seed: mongodb+srv:// (MongoDB Atlas / remote) URIs are blocked. Use localhost or 127.0.0.1 only.');
  }

  if (!/^mongodb:\/\//i.test(trimmed)) {
    throw new Error('Refusing to seed: MONGODB_URI must start with mongodb:// and point to localhost or 127.0.0.1.');
  }

  // Extract authority segment between mongodb:// and the first / or ?
  const afterScheme = trimmed.slice('mongodb://'.length);
  const authority = afterScheme.split(/[/?]/)[0] || '';
  const hostsPart = authority.includes('@') ? authority.slice(authority.lastIndexOf('@') + 1) : authority;
  const hostEntries = hostsPart.split(',').map((h) => h.trim()).filter(Boolean);

  if (hostEntries.length === 0) {
    throw new Error('Refusing to seed: MONGODB_URI has no valid hostname.');
  }

  for (const entry of hostEntries) {
    if (entry.startsWith('[')) {
      throw new Error('Refusing to seed: Only localhost and 127.0.0.1 MongoDB hosts are allowed.');
    }
    const hostname = entry.split(':')[0].toLowerCase();
    if (!ALLOWED_LOCAL_HOSTS.has(hostname)) {
      throw new Error(`Refusing to seed: Host "${hostname}" is not permitted. Only localhost and 127.0.0.1 are allowed.`);
    }
  }
}

export function assertLocalSeedEnvironment(uri, nodeEnv = process.env.NODE_ENV) {
  if (nodeEnv === 'production') {
    throw new Error('Refusing to seed: NODE_ENV is "production". Demo seeding is strictly disabled in production.');
  }
  validateLocalMongoUri(uri);
}

export function buildRestaurantDoc(r, now) {
  return {
    ...r,
    published: true,
    active: true,
    isSeeded: true,
    dataSource: 'demo_simulated',
    listingSource: 'curated_demo',
    pricingSource: 'demo_simulated',
    reviewsSource: 'demo',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildMenuItemDoc(m, now) {
  return {
    ...m,
    isSeeded: true,
    dataSource: 'demo_simulated',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildDealDoc(d, now) {
  return {
    ...d,
    published: false,
    active: false,
    isSeeded: true,
    dataSource: 'demo_simulated',
    priceSource: 'demo_simulated',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildPriceComparisonDoc(p, now) {
  return {
    ...p,
    isSeeded: true,
    dataSource: 'demo_simulated',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildReviewDoc(rv, now) {
  return {
    ...rv,
    isSeeded: true,
    dataSource: 'demo_simulated',
    reviewSource: 'demo',
    createdAt: now,
  };
}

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

function loadTsModule(relPath) {
  const fullPath = path.join(rootDir, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, require, mod);
  return mod.exports;
}

async function ensurePriceComparisonUniqueIndex(col) {
  const duplicates = await col
    .aggregate([
      {
        $group: {
          _id: { restaurantId: '$restaurantId', itemName: '$itemName' },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();

  if (duplicates.length > 0) {
    console.warn(
      `[seed] Found ${duplicates.length} duplicate (restaurantId, itemName) group(s) in price_comparisons. Skipping unique index creation to avoid altering existing data.`
    );
    return false;
  }

  await col.createIndex({ restaurantId: 1, itemName: 1 }, { unique: true });
  return true;
}

async function seedCollection(col, items, keyFn, validateFn, transformFn, isDryRun) {
  const stats = { total: items.length, inserted: 0, skipped: 0, failed: 0 };
  for (const item of items) {
    try {
      if (!validateFn(item)) {
        stats.failed += 1;
        continue;
      }
      const existing = await col.findOne(keyFn(item));
      if (existing) {
        stats.skipped += 1;
        continue;
      }
      if (!isDryRun) {
        await col.insertOne(transformFn(item));
      }
      stats.inserted += 1;
    } catch (err) {
      console.error('   Error processing record:', sanitizeMongoError(err));
      stats.failed += 1;
    }
  }
  return stats;
}

async function runSeed() {
  const isDryRun = process.argv.includes('--dry-run');
  console.log('----------------------------------------------------');
  console.log('Khao Hatke — MongoDB Local-Only Seed Script');
  console.log(`Mode: ${isDryRun ? 'DRY RUN (zero writes, no index creation)' : 'LIVE LOCAL WRITE'}`);
  console.log('----------------------------------------------------');

  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || 'khao_hatke';

  // Strict safety check BEFORE connecting or performing any writes
  assertLocalSeedEnvironment(uri, process.env.NODE_ENV);

  const restaurantsMod = loadTsModule('data/restaurants.ts');
  const dealsMod = loadTsModule('data/deals.ts');

  const rawRestaurants = restaurantsMod.restaurants || [];
  const menuItems = restaurantsMod.menuItems || [];
  const reviews = restaurantsMod.reviews || [];
  const dishPriceMap = restaurantsMod.dishPriceComparisonsByRestaurant || {};
  const deals = dealsMod.deals || [];

  const priceComparisonDocs = [];
  for (const [restaurantId, list] of Object.entries(dishPriceMap)) {
    for (const comp of list) {
      priceComparisonDocs.push({
        id: `pc_${restaurantId}_${comp.itemName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        restaurantId,
        ...comp,
      });
    }
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
  await client.connect();
  try {
    const db = client.db(dbName);
    console.log(`Connected to local database: "${dbName}"\n`);

    const now = new Date().toISOString();

    if (!isDryRun) {
      await Promise.all([
        db.collection('restaurants').createIndex({ id: 1 }, { unique: true, sparse: true }),
        db.collection('restaurants').createIndex({ slug: 1 }, { unique: true, sparse: true }),
        db.collection('menu_items').createIndex({ id: 1 }, { unique: true, sparse: true }),
        db.collection('menu_items').createIndex({ restaurantId: 1, category: 1 }),
        db.collection('deals').createIndex({ id: 1 }, { unique: true, sparse: true }),
        db.collection('reviews').createIndex({ id: 1 }, { unique: true, sparse: true }),
      ]);
      await ensurePriceComparisonUniqueIndex(db.collection('price_comparisons'));
    }

    const restaurantStats = await seedCollection(
      db.collection('restaurants'),
      rawRestaurants,
      (r) => ({ $or: [{ id: r.id }, { slug: r.slug }] }),
      (r) => Boolean(r.id && r.name && r.city),
      (r) => buildRestaurantDoc(r, now),
      isDryRun
    );

    const menuStats = await seedCollection(
      db.collection('menu_items'),
      menuItems,
      (m) => ({ id: m.id }),
      (m) => Boolean(m.id && m.restaurantId && m.name),
      (m) => buildMenuItemDoc(m, now),
      isDryRun
    );

    const dealStats = await seedCollection(
      db.collection('deals'),
      deals,
      (d) => ({ id: d.id }),
      (d) => Boolean(d.id && d.restaurantId && d.title),
      (d) => buildDealDoc(d, now),
      isDryRun
    );

    const priceStats = await seedCollection(
      db.collection('price_comparisons'),
      priceComparisonDocs,
      (p) => ({ restaurantId: p.restaurantId, itemName: p.itemName }),
      (p) => Boolean(p.restaurantId && p.itemName && Array.isArray(p.rows)),
      (p) => buildPriceComparisonDoc(p, now),
      isDryRun
    );

    const reviewStats = await seedCollection(
      db.collection('reviews'),
      reviews,
      (rv) => ({ id: rv.id }),
      (rv) => Boolean(rv.id && rv.restaurantId && rv.author),
      (rv) => buildReviewDoc(rv, now),
      isDryRun
    );

    const verb = isDryRun ? 'would insert' : 'inserted';
    console.log(`Migration Summary (${verb}):`);
    console.log('  restaurants       :', restaurantStats);
    console.log('  menu_items        :', menuStats);
    console.log('  deals             :', dealStats);
    console.log('  price_comparisons :', priceStats);
    console.log('  reviews           :', reviewStats);
  } finally {
    await client.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runSeed().catch((err) => {
    console.error('Seed blocked/failed:', sanitizeMongoError(err));
    process.exit(1);
  });
}
