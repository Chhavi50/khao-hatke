import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const rootDir = process.cwd();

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

const dealsMod = loadTs("services/deals.ts");
const calcMod = loadTs("services/cost-calculator.ts", { "@/services/deals": dealsMod });
const compareMod = loadTs("services/compare.ts", {
  "@/services/cost-calculator": calcMod,
});

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

async function runTests() {
  // 1. Cost breakdown with taxes, packaging, delivery, and discount
  const fullBreakdown = calcMod.calculateCostBreakdown({
    itemSubtotal: 400,
    taxes: 20,
    packagingFee: 15,
    deliveryFee: 35,
    discount: 50,
    orderType: "delivery",
    provenanceStatus: "verified",
  });
  assert.equal(fullBreakdown.isAvailable, true);
  assert.equal(fullBreakdown.estimatedTotal, 420); // 400 + 20 + 15 + 35 - 50
  assert.equal(fullBreakdown.isEstimated, true); // platformFee is unavailable -> excludedCharges
  assert.ok(fullBreakdown.excludedCharges.some((c) => c.includes("Platform fee")));
  console.log("PASS 1: Transparent cost calculation (400 + 20 + 15 + 35 - 50 = 420) & excludedCharges tracking");

  // 2. Missing prices -> unavailable, never 0
  const missingPrice = calcMod.calculateCostBreakdown({ itemSubtotal: null });
  assert.equal(missingPrice.isAvailable, false);
  assert.equal(missingPrice.estimatedTotal, null);
  assert.equal(missingPrice.provenance, "unavailable");
  console.log("PASS 2: Missing item price returns unavailable & null total (never ₹0)");

  // 3. Unavailable delivery charge on delivery order -> excluded, isComplete = false
  const missingDelivery = calcMod.calculateCostBreakdown({
    itemSubtotal: 300,
    taxes: 15,
    packagingFee: 10,
    deliveryFee: null,
    platformFee: 5,
    orderType: "delivery",
    provenanceStatus: "verified",
  });
  assert.equal(missingDelivery.isAvailable, true);
  assert.equal(missingDelivery.isComplete, false);
  assert.equal(missingDelivery.estimatedTotal, 330);
  assert.ok(missingDelivery.excludedCharges.includes("Delivery charge (Unavailable)"));
  console.log("PASS 3: Unavailable delivery charge excluded, never treated as ₹0");

  // 4. Zero current price
  const zeroPrice = calcMod.calculateCostBreakdown({
    itemSubtotal: 0,
    taxes: 0,
    orderType: "dine-in",
    provenanceStatus: "verified",
  });
  assert.equal(zeroPrice.isAvailable, true);
  assert.equal(zeroPrice.estimatedTotal, 0);
  console.log("PASS 4: Zero item price handled cleanly");

  // 5. Negative prices & negative fees rejected
  const negPrice = calcMod.calculateCostBreakdown({ itemSubtotal: -50 });
  assert.equal(negPrice.isAvailable, false);
  assert.ok(negPrice.validationErrors.length > 0);

  const negFee = calcMod.calculateCostBreakdown({ itemSubtotal: 200, deliveryFee: -10, orderType: "delivery" });
  assert.equal(negFee.isAvailable, false);
  assert.ok(negFee.validationErrors.some((e) => e.includes("negative")));
  console.log("PASS 5: Negative prices and fees rejected");

  // 6. Provenance & Freshness gate (demo_simulated, stale >90d, expired, or missing timestamp/source never labeled verified!)
  const verifiedProv = calcMod.resolvePriceProvenance({
    platform: "Direct",
    orderType: "dine-in",
    itemPrice: 200,
    finalPrice: 200,
    isAvailable: true,
    verificationStatus: "verified_menu",
    sourceNote: "Physical in-store menu",
    lastUpdated: new Date().toISOString().slice(0, 10),
  });
  assert.equal(verifiedProv.status, "verified");
  assert.equal(verifiedProv.label, "Verified");

  const staleProv = calcMod.resolvePriceProvenance({
    platform: "Direct",
    orderType: "dine-in",
    itemPrice: 200,
    finalPrice: 200,
    isAvailable: true,
    verificationStatus: "verified_menu",
    sourceNote: "Physical in-store menu",
    lastUpdated: "2026-06-15", // > 90 days old
  });
  assert.equal(staleProv.status, "indicative");
  assert.equal(staleProv.label, "Outdated");

  const expiredProv = calcMod.resolvePriceProvenance({
    platform: "Direct",
    orderType: "dine-in",
    itemPrice: 200,
    finalPrice: 200,
    isAvailable: true,
    verificationStatus: "verified_menu",
    sourceNote: "Physical in-store menu",
    lastUpdated: new Date().toISOString().slice(0, 10),
    validUntil: "2026-01-01",
  });
  assert.equal(expiredProv.status, "indicative");
  assert.equal(expiredProv.label, "Expired");

  const missingDateProv = calcMod.resolvePriceProvenance({
    platform: "Direct",
    orderType: "dine-in",
    itemPrice: 200,
    finalPrice: 200,
    isAvailable: true,
    verificationStatus: "verified_menu",
    sourceNote: "Physical in-store menu",
    lastUpdated: "",
  });
  assert.equal(missingDateProv.status, "estimated");

  const simProv = calcMod.resolvePriceProvenance({
    platform: "Platform A",
    orderType: "delivery",
    itemPrice: 250,
    finalPrice: 280,
    isAvailable: true,
    verificationStatus: "demo_simulated",
    lastUpdated: "2026-12-01",
  });
  assert.equal(simProv.status, "indicative");
  assert.notEqual(simProv.status, "verified");

  const estProv = calcMod.resolvePriceProvenance({
    platform: "Direct",
    orderType: "takeaway",
    itemPrice: 210,
    finalPrice: 210,
    isAvailable: true,
    verificationStatus: "estimated",
    lastUpdated: "2026-12-01",
  });
  assert.equal(estProv.status, "estimated");
  console.log("PASS 6: Provenance & freshness gate accurately distinguishes Verified, Outdated, Expired, Estimated, and Indicative");

  // 7. Live /api/compare tests for 1, 2, 3 restaurants & invalid IDs
  const oneRes = await (await fetch(`${BASE}/api/compare?ids=r1`)).json();
  assert.equal(oneRes.items.length, 1);
  assert.equal(oneRes.missingIds.length, 0);

  const twoRes = await (await fetch(`${BASE}/api/compare?ids=r1,r2`)).json();
  assert.equal(twoRes.items.length, 2);

  const threeRes = await (await fetch(`${BASE}/api/compare?ids=r1,r2,r3`)).json();
  assert.equal(threeRes.items.length, 3);
  assert.ok(threeRes.items.every((item) => Array.isArray(item.priceComparisons) && Array.isArray(item.deals)));

  // Enforce MAX_COMPARE=3 and track invalid IDs
  const invalidRes = await (await fetch(`${BASE}/api/compare?ids=r1,invalid_xyz_999,r2,r4`)).json();
  assert.equal(invalidRes.items.length, 2); // r1, r2 (r4 sliced off by MAX_COMPARE=3)
  assert.deepEqual(invalidRes.missingIds, ["invalid_xyz_999"]);
  console.log("PASS 7: Live /api/compare tested for 1, 2, 3 restaurants, MAX_COMPARE cap, and invalid IDs");

  // 8. Best Value Analysis
  const bestAnalysis = compareMod.getBestValueAnalysis(threeRes.items);
  assert.ok(bestAnalysis && bestAnalysis.restaurant);
  assert.ok(bestAnalysis.reason.length > 0);
  console.log("PASS 8: Best Value analysis computed:", bestAnalysis.restaurant.name, "->", bestAnalysis.reason);

  // 9. /compare page renders 200 OK
  const comparePage = await fetch(`${BASE}/compare`);
  assert.equal(comparePage.status, 200);
  console.log("PASS 9: /compare page renders 200 OK");

  console.log("\nALL PRICE COMPARISON ENGINE TESTS PASSED (9/9).");
}

runTests().catch((err) => {
  console.error("Compare engine test failed:", err);
  process.exit(1);
});
