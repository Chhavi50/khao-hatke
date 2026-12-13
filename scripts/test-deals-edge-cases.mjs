import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";

// Load .env.local without external dependencies
const envPath = path.resolve(".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || "khao_hatke";
assert.ok(MONGODB_URI, "MONGODB_URI must be configured in .env.local");

const TEST_PREFIX = `d_edge_${Date.now()}`;
const createdIds = [];
const client = new MongoClient(MONGODB_URI);

const pastIso = new Date(Date.now() - 3 * 86400000).toISOString();
const futureStartIso = new Date(Date.now() + 2 * 86400000).toISOString();
const futureEndIso = new Date(Date.now() + 10 * 86400000).toISOString();

async function fetchDeals(includeExpired = false) {
  const res = await fetch(`${BASE}/api/deals${includeExpired ? "?includeExpired=true" : ""}`);
  assert.equal(res.status, 200);
  const json = await res.json();
  return json.deals || [];
}

try {
  await client.connect();
  const db = client.db(MONGODB_DB);
  const dealsCol = db.collection("deals");

  // 1. Expired deal excluded from active deals & included with includeExpired=true
  const expId = `${TEST_PREFIX}_expired`;
  createdIds.push(expId);
  await dealsCol.insertOne({
    id: expId,
    restaurantId: "r1",
    title: "Edge Expired Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 300,
    expiresAt: pastIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(false)).some((d) => d.id === expId));
  assert.ok((await fetchDeals(true)).some((d) => d.id === expId));
  console.log("PASS 1: Expired deal excluded from active deals & included with includeExpired=true");

  // 2. Future-scheduled deal hidden until startsAt
  const futId = `${TEST_PREFIX}_future`;
  createdIds.push(futId);
  await dealsCol.insertOne({
    id: futId,
    restaurantId: "r1",
    title: "Edge Future Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 350,
    startsAt: futureStartIso,
    expiresAt: futureEndIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(false)).some((d) => d.id === futId));
  assert.ok(!(await fetchDeals(true)).some((d) => d.id === futId));
  console.log("PASS 2: Future-scheduled deal hidden until startsAt");

  // 3. Unpublished deal excluded from public API
  const unpubId = `${TEST_PREFIX}_unpub`;
  createdIds.push(unpubId);
  await dealsCol.insertOne({
    id: unpubId,
    restaurantId: "r1",
    title: "Edge Unpublished Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 300,
    expiresAt: futureEndIso,
    published: false,
    active: true,
    archived: false,
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(true)).some((d) => d.id === unpubId));
  console.log("PASS 3: Unpublished deal excluded from public API");

  // 4. Inactive deal excluded from public API
  const inactId = `${TEST_PREFIX}_inactive`;
  createdIds.push(inactId);
  await dealsCol.insertOne({
    id: inactId,
    restaurantId: "r1",
    title: "Edge Inactive Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 300,
    expiresAt: futureEndIso,
    published: true,
    active: false,
    archived: false,
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(true)).some((d) => d.id === inactId));
  console.log("PASS 4: Inactive deal excluded from public API");

  // 5. Archived deal excluded from public API even if published=true
  const archId = `${TEST_PREFIX}_archived`;
  createdIds.push(archId);
  await dealsCol.insertOne({
    id: archId,
    restaurantId: "r1",
    title: "Edge Archived Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 300,
    expiresAt: futureEndIso,
    published: true,
    active: true,
    archived: true,
    archivedAt: new Date().toISOString(),
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(true)).some((d) => d.id === archId));
  console.log("PASS 5: Archived deal excluded from public API");

  // 6. Duplicate deal ID rejected by MongoDB unique index (E11000)
  let dupRejected = false;
  try {
    await dealsCol.insertOne({
      id: expId,
      restaurantId: "r1",
      title: "Duplicate Deal",
      platform: "Direct",
      originalPrice: 200,
      currentPrice: 100,
      expiresAt: futureEndIso,
      published: true,
      active: true,
    });
  } catch (err) {
    dupRejected = err?.code === 11000;
  }
  assert.equal(dupRejected, true, "Duplicate deal id must trigger E11000");
  console.log("PASS 6: Duplicate deal ID rejected by MongoDB unique index (E11000)");

  // 7. Zero current price (100% OFF) served cleanly
  const zeroId = `${TEST_PREFIX}_zero`;
  createdIds.push(zeroId);
  await dealsCol.insertOne({
    id: zeroId,
    restaurantId: "r1",
    title: "Edge Zero Price Deal",
    platform: "Direct",
    originalPrice: 300,
    currentPrice: 0,
    expiresAt: futureEndIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
  });
  const zeroFound = (await fetchDeals(false)).find((d) => d.id === zeroId);
  assert.ok(zeroFound, "Zero-price valid deal must be served");
  assert.equal(zeroFound.currentPrice, 0);
  console.log("PASS 7: Zero current price accepted cleanly (100% OFF)");

  // 8. Deal referencing nonexistent restaurant is excluded from public /api/deals
  const ghostId = `${TEST_PREFIX}_ghost_rest`;
  createdIds.push(ghostId);
  await dealsCol.insertOne({
    id: ghostId,
    restaurantId: "nonexistent_restaurant_xyz_999",
    title: "Orphaned Deal",
    platform: "Direct",
    originalPrice: 400,
    currentPrice: 200,
    expiresAt: futureEndIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
  });
  assert.ok(!(await fetchDeals(true)).some((d) => d.id === ghostId));
  console.log("PASS 8: Deal with nonexistent restaurantId excluded from public /api/deals");

  // 9. Public /api/deals ignores removed admin mutation endpoints (404)
  for (const method of ["PUT", "PATCH", "DELETE"]) {
    const res = await fetch(`${BASE}/api/admin/deals/${expId}`, { method });
    assert.equal(res.status, 404, `Removed /api/admin/deals/[id] ${method} must return 404`);
  }
  console.log("PASS 9: Removed /api/admin/deals/[id] PUT, PATCH, and DELETE return 404");

  console.log("\nALL 9 EDGE-CASE TESTS PASSED (9/9).");
} finally {
  if (createdIds.length > 0) {
    await client.db(MONGODB_DB).collection("deals").deleteMany({ id: { $in: createdIds } });
  }
  await client.close();
}
