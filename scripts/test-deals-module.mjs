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

const TEST_PREFIX = `d_test_mod_${Date.now()}`;
const TEST_REST_ID = `r_test_mod_${Date.now()}`;
const createdDealIds = [];

const client = new MongoClient(MONGODB_URI);

try {
  await client.connect();
  const db = client.db(MONGODB_DB);
  const dealsCol = db.collection("deals");
  const restaurantsCol = db.collection("restaurants");

  // 1. Removed admin deals API must return 404
  const removedGet = await fetch(`${BASE}/api/admin/deals`);
  assert.equal(removedGet.status, 404, "Removed /api/admin/deals GET must return 404");
  const removedPost = await fetch(`${BASE}/api/admin/deals`, { method: "POST", body: "{}" });
  assert.equal(removedPost.status, 404, "Removed /api/admin/deals POST must return 404");
  console.log("PASS: 1. Removed /api/admin/deals returns 404");

  // 2. Public /api/deals returns valid deals array & provenance
  const pubRes = await fetch(`${BASE}/api/deals`);
  assert.equal(pubRes.status, 200);
  const pubJson = await pubRes.json();
  assert.ok(Array.isArray(pubJson.deals), "Public /api/deals must return deals array");
  console.log(`PASS: 2. Public /api/deals returned ${pubJson.deals.length} active deal(s)`);

  // 3. Insert an active published test deal & verify it appears in public /api/deals
  const activeId = `${TEST_PREFIX}_active`;
  createdDealIds.push(activeId);
  const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
  const pastIso = new Date(Date.now() - 2 * 86400000).toISOString();

  await dealsCol.insertOne({
    id: activeId,
    restaurantId: "r1",
    title: "Module Test Active Deal",
    platform: "Direct",
    originalPrice: 500,
    currentPrice: 350,
    expiresAt: futureIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const activeList = await (await fetch(`${BASE}/api/deals`)).json();
  const foundActive = activeList.deals.find((d) => d.id === activeId);
  assert.ok(foundActive, "Active published deal must appear in /api/deals");
  assert.equal(foundActive.priceSource, "estimated");
  console.log("PASS: 3. Active published deal persisted in MongoDB and served by /api/deals");

  // 4. Updating deal in MongoDB reflects immediately on /api/deals
  await dealsCol.updateOne({ id: activeId }, { $set: { title: "Module Test Updated Deal", currentPrice: 300 } });
  const updatedList = await (await fetch(`${BASE}/api/deals`)).json();
  const foundUpdated = updatedList.deals.find((d) => d.id === activeId);
  assert.equal(foundUpdated?.title, "Module Test Updated Deal");
  assert.equal(foundUpdated?.currentPrice, 300);
  console.log("PASS: 4. Deal updates reflect immediately on public /api/deals");

  // 5. Unpublished deal hidden from public /api/deals
  await dealsCol.updateOne({ id: activeId }, { $set: { published: false } });
  const unpubList = await (await fetch(`${BASE}/api/deals`)).json();
  assert.ok(!unpubList.deals.some((d) => d.id === activeId), "Unpublished deal must be hidden");
  console.log("PASS: 5. Unpublished deal hidden from public /api/deals");

  // 6. Archived deal stays in MongoDB but disappears from public /api/deals
  await dealsCol.updateOne(
    { id: activeId },
    { $set: { published: true, active: false, archived: true, archivedAt: new Date().toISOString() } }
  );
  const archList = await (await fetch(`${BASE}/api/deals?includeExpired=true`)).json();
  assert.ok(!archList.deals.some((d) => d.id === activeId), "Archived deal must stay hidden even with includeExpired=true");
  const archDoc = await dealsCol.findOne({ id: activeId });
  assert.equal(archDoc?.archived, true, "Archived deal must remain stored in MongoDB");
  console.log("PASS: 6. Archived deal preserved in MongoDB and hidden from public");

  // 7. Expired deal excluded from active deals & included with includeExpired=true
  const expId = `${TEST_PREFIX}_expired`;
  createdDealIds.push(expId);
  await dealsCol.insertOne({
    id: expId,
    restaurantId: "r1",
    title: "Module Test Expired Deal",
    platform: "Direct",
    originalPrice: 400,
    currentPrice: 250,
    expiresAt: pastIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const activeOnly = await (await fetch(`${BASE}/api/deals`)).json();
  assert.ok(!activeOnly.deals.some((d) => d.id === expId), "Expired deal must not appear as active");
  const withExpired = await (await fetch(`${BASE}/api/deals?includeExpired=true`)).json();
  assert.ok(withExpired.deals.some((d) => d.id === expId), "Expired deal must appear with includeExpired=true");
  console.log("PASS: 7. Expired deal excluded from active listing & shown with includeExpired=true");

  // 8. Customer /deals SSR page renders 200 OK
  const pageRes = await fetch(`${BASE}/deals`);
  assert.equal(pageRes.status, 200);
  const html = await pageRes.text();
  assert.ok(html.includes("Khao Hatke"), "/deals page should render app content");
  console.log("PASS: 8. Customer /deals page renders 200 OK");

  // 9. Deal linked to unpublished restaurant is excluded from /api/deals
  await restaurantsCol.insertOne({
    id: TEST_REST_ID,
    slug: TEST_REST_ID,
    name: "Hidden Test Kitchen",
    city: "Chandigarh",
    category: "restaurant",
    cuisines: ["Indian"],
    priceForTwo: 500,
    rating: 4.0,
    reviewCount: 1,
    published: false,
    active: true,
    image: "/images/khao-hatke-logo.png",
    images: [],
  });
  const hiddenRestDealId = `${TEST_PREFIX}_hidden_rest`;
  createdDealIds.push(hiddenRestDealId);
  await dealsCol.insertOne({
    id: hiddenRestDealId,
    restaurantId: TEST_REST_ID,
    title: "Hidden Restaurant Deal",
    platform: "Direct",
    originalPrice: 300,
    currentPrice: 199,
    expiresAt: futureIso,
    published: true,
    active: true,
    archived: false,
    priceSource: "estimated",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const hiddenRestDeals = await (await fetch(`${BASE}/api/deals`)).json();
  assert.ok(
    !hiddenRestDeals.deals.some((d) => d.id === hiddenRestDealId),
    "Deals belonging to unpublished restaurants must not be exposed"
  );
  console.log("PASS: 9. Deals for unpublished restaurants are excluded from public /api/deals");

  console.log("\nALL DEALS MODULE TESTS PASSED (9/9).");
} finally {
  if (createdDealIds.length > 0) {
    await client.db(MONGODB_DB).collection("deals").deleteMany({ id: { $in: createdDealIds } });
  }
  await client.db(MONGODB_DB).collection("restaurants").deleteOne({ id: TEST_REST_ID });
  await client.close();
}
