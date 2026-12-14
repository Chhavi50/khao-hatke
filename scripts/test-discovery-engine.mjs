import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

async function fetchJson(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  console.log("=== KHAO HATKE RESTAURANT DISCOVERY & SEARCH ENGINE TESTS ===");

  // 1. Search by restaurant name (partial, case-insensitive)
  {
    const { status, data } = await fetchJson("/api/restaurants?q=brew&city=all");
    assert.equal(status, 200);
    assert.ok(data.total >= 1, "Expected at least 1 match for 'brew'");
    assert.equal(data.restaurants[0].name, "Brew & Bloom", "Exact/prefix name match should rank first");
    console.log(`PASS 1: Search by name ('brew') -> top match: ${data.restaurants[0].name} (total=${data.total})`);
  }

  // 2. Search by cuisine
  {
    const { status, data } = await fetchJson("/api/restaurants?q=chinese&city=all");
    assert.equal(status, 200);
    assert.ok(data.restaurants.some((r) => r.name === "Wok Lane"), "Expected Wok Lane for 'chinese'");
    console.log(`PASS 2: Search by cuisine ('chinese') -> found ${data.total} place(s)`);
  }

  // 3. Search by dish name from MongoDB menu_items
  {
    const { status, data } = await fetchJson("/api/restaurants?q=cappuccino&city=all");
    assert.equal(status, 200);
    assert.ok(data.restaurants.some((r) => r.id === "r1"), "Expected Brew & Bloom (r1) via menu_items dish 'Cappuccino'");
    console.log(`PASS 3: Search by dish ('cappuccino') -> matched ${data.restaurants.map((r) => r.name).join(", ")}`);
  }

  // 4. Combined filters (city + cuisine + price bucket + rating + dining channel)
  {
    const { status, data } = await fetchJson(
      "/api/restaurants?city=Chandigarh&cuisine=Pizza&price=300-500&rating=4.0&mode=delivery"
    );
    assert.equal(status, 200);
    assert.ok(data.total >= 1, "Expected at least 1 restaurant matching combined Chandigarh+Pizza+300-500+4.0+delivery");
    for (const r of data.restaurants) {
      assert.equal(r.city, "Chandigarh");
      assert.ok(r.cuisines.includes("Pizza"));
      assert.ok(r.priceForTwo >= 300 && r.priceForTwo <= 500);
      assert.ok(r.rating >= 4.0);
    }
    console.log(`PASS 4: Combined filters -> ${data.restaurants.map((r) => r.name).join(", ")}`);
  }

  // 5. Sorting: lowest-price, highest-rated, most-popular, and distance without/with coords
  {
    const lowPrice = await fetchJson("/api/restaurants?city=all&sort=lowest-price&limit=20");
    assert.equal(lowPrice.status, 200);
    const prices = lowPrice.data.restaurants.map((r) => r.bestPrice ?? r.priceForTwo);
    for (let i = 1; i < prices.length; i++) {
      if (prices[i - 1] > 0 && prices[i] > 0) {
        assert.ok(prices[i - 1] <= prices[i], `Expected ascending prices, got ${prices[i - 1]} before ${prices[i]}`);
      }
    }

    const highRated = await fetchJson("/api/restaurants?city=all&sort=highest-rated&limit=20");
    assert.equal(highRated.status, 200);
    const ratings = highRated.data.restaurants.map((r) => r.rating);
    for (let i = 1; i < ratings.length; i++) {
      assert.ok(ratings[i - 1] >= ratings[i], `Expected descending ratings, got ${ratings[i - 1]} before ${ratings[i]}`);
    }

    const mostReviewed = await fetchJson("/api/restaurants?city=all&sort=most-popular&limit=20");
    assert.equal(mostReviewed.status, 200);
    const reviews = mostReviewed.data.restaurants.map((r) => r.reviewCount);
    for (let i = 1; i < reviews.length; i++) {
      assert.ok(reviews[i - 1] >= reviews[i], `Expected descending reviewCount`);
    }
    console.log("PASS 5: Sorting (lowest-price, highest-rated, most-popular) verified");
  }

  // 6. Restaurants without coordinates & no userLocation -> distanceKm must be null (never fake static distance)
  {
    const noGps = await fetchJson("/api/restaurants?city=all&limit=20");
    assert.equal(noGps.status, 200);
    for (const r of noGps.data.restaurants) {
      assert.equal(r.distanceKm, null, `Expected distanceKm=null when no userLocation is sent (got ${r.distanceKm} on ${r.name})`);
    }
    console.log("PASS 6: Restaurants without userLocation/coordinates expose distanceKm=null (no fake distances)");
  }

  // 7. Invalid parameters & >80-char query
  {
    const longQ = "a".repeat(85);
    const tooLong = await fetchJson(`/api/restaurants?q=${longQ}`);
    assert.equal(tooLong.status, 400, "Expected HTTP 400 for >80 char search query");

    const badParams = await fetchJson("/api/restaurants?city=all&sort=invalid_sort&lat=notanumber&lng=999&rating=abc");
    assert.equal(badParams.status, 200, "Invalid optional params should fall back safely without 500");
    assert.ok(badParams.data.total >= 1);
    console.log("PASS 7: Invalid parameters and >80 char query handled safely");
  }

  // 8. Empty results (must NOT fall back to fake/demo data)
  {
    const empty = await fetchJson("/api/restaurants?q=nonexistentdishxyz123&city=all");
    assert.equal(empty.status, 200);
    assert.equal(empty.data.total, 0);
    assert.deepEqual(empty.data.restaurants, []);
    assert.equal(empty.data.isFallback, false);
    console.log("PASS 8: Empty results return total=0, restaurants=[] without demo fallback");
  }

  // 9. Pagination
  {
    const p1 = await fetchJson("/api/restaurants?city=all&limit=4&page=1");
    const p2 = await fetchJson("/api/restaurants?city=all&limit=4&page=2");
    assert.equal(p1.status, 200);
    assert.equal(p2.status, 200);
    assert.equal(p1.data.restaurants.length, 4);
    assert.ok(p2.data.restaurants.length >= 1);
    assert.ok(p1.data.totalPages >= 2);
    const ids1 = new Set(p1.data.restaurants.map((r) => r.id));
    for (const r of p2.data.restaurants) {
      assert.ok(!ids1.has(r.id), `Page 2 repeated restaurant ${r.id} from Page 1`);
    }
    console.log(`PASS 9: Pagination verified (page 1: 4 items, page 2: ${p2.data.restaurants.length} items, totalPages=${p1.data.totalPages})`);
  }

  // 10. Autocomplete suggestions from MongoDB (including dish names)
  {
    const { status, data } = await fetchJson("/api/restaurants?suggest=1&q=margh&city=all");
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.suggestions));
    assert.ok(data.suggestions.some((s) => s.toLowerCase().includes("margh")), "Expected Margherita dish suggestion from MongoDB");
    console.log(`PASS 10: MongoDB autocomplete suggestions verified (${data.suggestions.join(", ")})`);
  }

  console.log("ALL DISCOVERY ENGINE TESTS PASSED (10/10).");
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
