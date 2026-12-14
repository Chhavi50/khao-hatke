import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { MongoClient } from "mongodb";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const rootDir = process.cwd();

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const TEST_DB_NAME = "khao_hatke_test";
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("MONGODB_URI is required to run the MongoDB test suite.");
  process.exit(1);
}

// Point module imports to isolated test DB
process.env.MONGODB_DB = TEST_DB_NAME;

function loadTs(relPath, mocks = {}) {
  const fullPath = path.join(rootDir, relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const customRequire = (id) => {
    if (mocks[id]) return mocks[id];
    if (id.startsWith("@/")) {
      const target = id.slice(2);
      const tsPath = path.join(rootDir, `${target}.ts`);
      if (fs.existsSync(tsPath)) return loadTs(`${target}.ts`, mocks);
    }
    return require(id);
  };
  const fn = new Function("exports", "require", "module", transpiled.outputText);
  fn(mod.exports, customRequire, mod);
  return mod.exports;
}

async function runTests() {
  const results = [];
  async function test(name, fn) {
    try {
      await fn();
      console.log(`PASS: ${name}`);
      results.push({ name, ok: true });
    } catch (err) {
      console.error(`FAIL: ${name} ->`, err.message);
      results.push({ name, ok: false, error: err.message });
    }
  }

  const mongoMod = loadTs("lib/mongodb.ts");
  const dbRestaurantsMod = loadTs("lib/db-restaurants.ts", {
    "@/lib/mongodb": mongoMod,
  });
  const favStoreMod = loadTs("lib/favorites-store.ts", {
    "@/lib/mongodb": mongoMod,
  });

  const rawClient = new MongoClient(MONGODB_URI);
  await rawClient.connect();
  const testDb = rawClient.db(TEST_DB_NAME);
  await testDb.dropDatabase();

  await test("1. MongoDB connection & connection reuse", async () => {
    const c1 = await mongoMod.getMongoClient();
    const c2 = await mongoMod.getMongoClient();
    assert.equal(c1, c2, "Expected getMongoClient() to reuse the cached client instance");
    const db = await mongoMod.getMongoDb();
    assert.equal(db.databaseName, TEST_DB_NAME);
  });

  await test("2. Restaurant CRUD + strict field allowlist + publish toggle", async () => {
    const col = await mongoMod.getRestaurantsCollection();
    assert.equal(col.dbName, TEST_DB_NAME);

    const created = await dbRestaurantsMod.createAdminRestaurant({
      id: "test_r1",
      slug: "test-cafe-chandigarh",
      name: "Test Cafe",
      description: "Test description",
      image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4",
      images: ["https://images.unsplash.com/photo-1517248135467-4c7edcad34c4"],
      city: "Chandigarh",
      address: "Sector 17, Chandigarh",
      category: "Cafe",
      cuisines: ["Cafe", "Pizza"],
      tags: ["Study"],
      features: ["Wifi"],
      rating: 4.5,
      reviewCount: 10,
      priceForTwo: 500,
      openNow: true,
      openingHours: "9 AM - 10 PM",
      isVeg: true,
      bestPrice: 200,
      listedPrice: 260,
      listingSource: "verified_manual",
      pricingSource: "not_connected",
      reviewsSource: "user_submitted",
      lastUpdated: "2026-12-02",
      published: true,
      active: true,
    });
    assert.equal(created.id, "test_r1");

    const updated = await dbRestaurantsMod.updateAdminRestaurant("test_r1", {
      priceForTwo: 650,
      rating: 99, // should clamp to 5
      __protoPollutionAttempt: "bad",
    });
    assert.equal(updated.priceForTwo, 650);
    assert.equal(updated.rating, 5);
    assert.equal(updated.__protoPollutionAttempt, undefined);

    await dbRestaurantsMod.updateAdminRestaurant("test_r1", { published: false });
    const pubList = await dbRestaurantsMod.findPublishedRestaurants({ city: "Chandigarh" });
    assert.equal(pubList.some((r) => r.id === "test_r1"), false);

    const deleted = await dbRestaurantsMod.deleteAdminRestaurant("test_r1");
    assert.equal(deleted, true);
  });

  await test("3. Search, filtering, sorting, pagination & regex safety", async () => {
    for (let i = 1; i <= 5; i++) {
      await dbRestaurantsMod.createAdminRestaurant({
        id: `pg_r${i}`,
        slug: `pg-spot-${i}`,
        name: `Spot ${i}`,
        description: "Great food",
        image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4",
        images: [],
        city: i <= 3 ? "Chandigarh" : "Mohali",
        address: "Sector 10",
        category: "Cafe",
        cuisines: ["Cafe"],
        tags: [],
        features: [],
        rating: i,
        reviewCount: i * 10,
        priceForTwo: 400,
        openNow: true,
        openingHours: "10 AM - 10 PM",
        isVeg: true,
        bestPrice: null,
        listedPrice: null,
        published: true,
        active: true,
      });
    }

    const page1 = await dbRestaurantsMod.findPublishedRestaurants({ city: "Chandigarh", limit: 2, page: 1 });
    const page2 = await dbRestaurantsMod.findPublishedRestaurants({ city: "Chandigarh", limit: 2, page: 2 });
    assert.equal(page1.length, 2);
    assert.equal(page2.length, 1);
    assert.equal(page1[0].rating, 3);

    // Regex metacharacter safety (should not throw)
    const regexSafe = await dbRestaurantsMod.findPublishedRestaurants({ city: "Chandi[garh(", query: "(a+)+$" });
    assert.ok(Array.isArray(regexSafe));
  });

  await test("4. Favorites CRUD, duplicate prevention & user isolation", async () => {
    const fav1 = await favStoreMod.addFavorite("user_a", "pg_r1");
    assert.equal(fav1.userId, "user_a");

    // Duplicate call returns existing without creating duplicate row
    await favStoreMod.addFavorite("user_a", "pg_r1");
    const listA = await favStoreMod.listFavorites("user_a");
    assert.equal(listA.length, 1);

    // User isolation: user_b cannot see or remove user_a favorites
    const listB = await favStoreMod.listFavorites("user_b");
    assert.equal(listB.length, 0);
    const removedByB = await favStoreMod.removeFavorite("user_b", "pg_r1");
    assert.equal(removedByB, false);

    const removedByA = await favStoreMod.removeFavorite("user_a", "pg_r1");
    assert.equal(removedByA, true);
  });

  await test("5. Production fallback prevention on empty DB", async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const emptyCity = await dbRestaurantsMod.findPublishedRestaurants({ city: "NonExistentCityXYZ" });
      assert.equal(emptyCity.length, 0, "Production must not inject demoRestaurants for empty results");
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  await test("6. Database unavailable timeout handling", async () => {
    const badClient = new MongoClient("mongodb://127.0.0.1:27999/bad_db", {
      serverSelectionTimeoutMS: 500,
      connectTimeoutMS: 500,
    });
    await assert.rejects(() => mongoMod.withTimeout(badClient.connect(), 800, "DB unreachable"));
    await badClient.close().catch(() => {});
  });

  await test("7. Live HTTP security checks (/api/health, removed admin 404, invalid IDs)", async () => {
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "ok");

    const removedAdmin = await fetch(`${BASE_URL}/api/admin/restaurants`, { method: "POST", body: "{}" });
    assert.equal(removedAdmin.status, 404);

    const removedUpload = await fetch(`${BASE_URL}/api/admin/upload`, { method: "POST" });
    assert.equal(removedUpload.status, 404);

    const invalidIdRes = await fetch(`${BASE_URL}/restaurants/non-existent-id-xyz-999`);
    assert.equal(invalidIdRes.status, 404);
  });

  await testDb.dropDatabase();
  await rawClient.close();

  const cachedClient = await mongoMod.getMongoClient().catch(() => null);
  if (cachedClient) await cachedClient.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
  if (failed.length > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test suite error:", err);
  process.exit(1);
});
