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
const dishMod = loadTs("services/dish-comparison.ts", { "@/services/cost-calculator": calcMod });

const rA = { id: "ra", slug: "ra", name: "Restaurant A", city: "Chandigarh", cuisines: ["Indian"], rating: 4.5 };
const rB = { id: "rb", slug: "rb", name: "Restaurant B", city: "Chandigarh", cuisines: ["Indian"], rating: 4.3 };
const rC = { id: "rc", slug: "rc", name: "Restaurant C", city: "Chandigarh", cuisines: ["Indian"], rating: 4.1 };

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

async function runTests() {
  // 1. Same dish and same portion
  const samePortion = dishMod.analyzeDishComparison([
    {
      restaurant: rA,
      dish: {
        key: "1",
        name: "Paneer Butter Masala",
        price: 280,
        servingSize: "Full Bowl (350 g)",
        isAvailable: true,
        provenance: "verified",
      },
    },
    {
      restaurant: rB,
      dish: {
        key: "2",
        name: "Paneer Butter Masala",
        price: 350,
        servingSize: "Full Bowl (350 g)",
        isAvailable: true,
        provenance: "estimated",
      },
    },
  ]);
  assert.equal(samePortion.canDeclareWinner, true);
  assert.equal(samePortion.comparisonBasis, "identical_portion");
  assert.equal(samePortion.winnerRestaurantId, "ra");
  assert.equal(samePortion.priceDifference, 70);
  assert.equal(samePortion.percentageDifference, 20);
  assert.equal(samePortion.entries[0].pricePer100Unit, 80); // 280 / 350 * 100
  assert.equal(samePortion.entries[0].unitLabel, "100g");
  console.log("PASS 1: Same dish + same portion declares accurate winner, ₹ diff, % diff, and per-100g");

  // 2. Same dish and different portion (standardized g/ml vs non-weight/volume)
  const diffWeight = dishMod.analyzeDishComparison([
    {
      restaurant: rA,
      dish: { key: "1", name: "Cold Coffee", price: 150, servingSize: "250 ml", isAvailable: true, provenance: "verified" },
    },
    {
      restaurant: rB,
      dish: { key: "2", name: "Cold Coffee", price: 180, servingSize: "350 ml", isAvailable: true, provenance: "verified" },
    },
  ]);
  assert.ok(diffWeight.portionMismatchWarning);
  assert.equal(diffWeight.comparisonBasis, "per_100_unit");
  assert.equal(diffWeight.winnerRestaurantId, "rb"); // 180/3.5 = 51.43/100ml < 150/2.5 = 60/100ml

  const diffSlices = dishMod.analyzeDishComparison([
    {
      restaurant: rA,
      dish: { key: "1", name: "Margherita Pizza", price: 299, servingSize: "8-inch (4 Slices)", isAvailable: true, provenance: "verified" },
    },
    {
      restaurant: rB,
      dish: { key: "2", name: "Margherita Pizza", price: 399, servingSize: "10-inch (6 Slices)", isAvailable: true, provenance: "verified" },
    },
  ]);
  assert.ok(diffSlices.portionMismatchWarning);
  assert.equal(diffSlices.canDeclareWinner, false);
  assert.equal(diffSlices.winnerRestaurantId, null);
  console.log("PASS 2: Different portion sizes trigger warning; non-standardized portions withhold winner");

  // 3. Different dish names
  const diffNames = dishMod.analyzeDishComparison([
    { restaurant: rA, dish: { key: "1", name: "Chicken Biryani", price: 320, servingSize: "400 g", isAvailable: true, provenance: "verified" } },
    { restaurant: rB, dish: { key: "2", name: "Masala Dosa", price: 180, servingSize: "400 g", isAvailable: true, provenance: "verified" } },
  ]);
  assert.equal(diffNames.dishNamesMatch, false);
  assert.equal(diffNames.canDeclareWinner, false);
  console.log("PASS 3: Different dish names withhold fair price winner");

  // 4. Missing price
  const missingPrice = dishMod.analyzeDishComparison([
    { restaurant: rA, dish: { key: "1", name: "Veg Burger", price: null, servingSize: "150 g", isAvailable: false, provenance: "unavailable" } },
    { restaurant: rB, dish: { key: "2", name: "Veg Burger", price: 140, servingSize: "150 g", isAvailable: true, provenance: "verified" } },
  ]);
  assert.equal(missingPrice.canDeclareWinner, false);
  console.log("PASS 4: Missing price prevents winner declaration");

  // 5. Missing portion size
  const missingPortion = dishMod.analyzeDishComparison([
    { restaurant: rA, dish: { key: "1", name: "Veg Burger", price: 120, servingSize: undefined, isAvailable: true, provenance: "verified" } },
    { restaurant: rB, dish: { key: "2", name: "Veg Burger", price: 140, servingSize: "150 g", isAvailable: true, provenance: "verified" } },
  ]);
  assert.ok(missingPortion.portionMismatchWarning);
  assert.equal(missingPortion.canDeclareWinner, false);
  console.log("PASS 5: Missing portion size withholds unfair winner");

  // 6. Three-restaurant comparison
  const threeWay = dishMod.analyzeDishComparison([
    { restaurant: rA, dish: { key: "1", name: "Cappuccino", price: 180, servingSize: "250 ml", isAvailable: true, provenance: "verified" } },
    { restaurant: rB, dish: { key: "2", name: "Cappuccino", price: 160, servingSize: "250 ml", isAvailable: true, provenance: "estimated" } },
    { restaurant: rC, dish: { key: "3", name: "Cappuccino", price: 200, servingSize: "250 ml", isAvailable: true, provenance: "indicative" } },
  ]);
  assert.equal(threeWay.canDeclareWinner, true);
  assert.equal(threeWay.winnerRestaurantId, "rb");
  assert.equal(threeWay.priceDifference, 40);
  assert.equal(threeWay.entries[0].dish.provenance, "verified");
  assert.equal(threeWay.entries[1].dish.provenance, "estimated");
  assert.equal(threeWay.entries[2].dish.provenance, "indicative");
  console.log("PASS 6: Three-restaurant comparison & Estimated vs Verified provenance");

  // 7. Unavailable menu items
  const built = dishMod.buildSelectableDishes(
    [{ id: "m_unavail", restaurantId: "ra", name: "Truffle Fries", description: "", category: "Starters", price: 220, image: "", isAvailable: false }],
    []
  );
  assert.equal(built[0].isAvailable, false);
  console.log("PASS 7: Unavailable menu item flagged accurately");

  // 8. Invalid restaurant ID via /api/compare
  const apiRes = await (await fetch(`${BASE}/api/compare?ids=r1,invalid_rest_id,r2`)).json();
  assert.deepEqual(apiRes.missingIds, ["invalid_rest_id"]);
  assert.equal(apiRes.items.length, 2);
  console.log("PASS 8: Invalid restaurant ID handled safely via /api/compare");

  console.log("\nALL CUSTOM DISH COMPARISON TESTS PASSED (8/8).");
}

runTests().catch((err) => {
  console.error("Dish comparison test failed:", err);
  process.exit(1);
});
