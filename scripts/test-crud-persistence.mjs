import fs from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";

// Load .env.local if present so credentials are never hardcoded
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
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
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || "khao_hatke";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;

if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Missing required env vars: MONGODB_URI, ADMIN_EMAIL, and TEST_ADMIN_PASSWORD (or ADMIN_PASSWORD).");
  process.exit(1);
}

async function runTest() {
  console.log("====================================================");
  console.log("Khao Hatke — End-to-End MongoDB Data Persistence Test");
  console.log("====================================================\n");

  // Step 1: Admin Login
  console.log("1. Testing Admin Login...");
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    }),
  });

  if (!loginRes.ok) {
    throw new Error(`Admin login failed: ${loginRes.status} ${await loginRes.text()}`);
  }

  const setCookie = loginRes.headers.get("set-cookie");
  if (!setCookie) {
    throw new Error("No session cookie returned from login endpoint.");
  }
  const sessionCookie = setCookie.split(";")[0];
  console.log("Admin logged in successfully! Session cookie acquired.\n");

  // Direct MongoDB Client
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  const collection = db.collection("restaurants");

  const initialCount = await collection.countDocuments();
  console.log(`Initial restaurants in MongoDB: ${initialCount}\n`);

  // Step 2: Create a new Restaurant
  console.log("2. Testing Restaurant Creation (POST /api/admin/restaurants)...");
  const testRestaurantPayload = {
    name: "Tandoori Nights Test",
    city: "Chandigarh",
    address: "SCO 45, Sector 26, Chandigarh",
    description: "Authentic North Indian tandoori specialties and kebabs.",
    category: "North Indian",
    cuisines: ["North Indian", "Mughlai"],
    priceForTwo: 750,
    rating: 4.6,
    openingHours: "12:00 PM – 11:30 PM",
    published: true,
    active: true,
    contactPhone: "+91 98765 43210",
    isVeg: false,
  };

  const createRes = await fetch(`${BASE_URL}/api/admin/restaurants`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
    },
    body: JSON.stringify(testRestaurantPayload),
  });

  if (!createRes.ok) {
    throw new Error(`Create failed: ${createRes.status} ${await createRes.text()}`);
  }

  const createData = await createRes.json();
  const createdRestaurant = createData.restaurant;
  console.log(`Restaurant created via API! ID: ${createdRestaurant.id}, Slug: ${createdRestaurant.slug}`);

  // Verify directly in MongoDB
  const mongoDoc = await collection.findOne({ id: createdRestaurant.id });
  if (!mongoDoc) {
    throw new Error("FAILURE: Restaurant not found in MongoDB after API creation!");
  }
  console.log(`VERIFIED IN MONGODB: Document found directly in "${DB_NAME}.restaurants"!`);

  // Step 3: Fetch list and verify appearance
  console.log("3. Testing List Endpoints (Public & Admin)...");
  const publicListRes = await fetch(`${BASE_URL}/api/restaurants?q=Tandoori`);
  const publicData = await publicListRes.json();
  const foundInPublic = publicData.restaurants.some((r) => r.id === createdRestaurant.id);
  console.log(`   Found in Public Search: ${foundInPublic ? "YES" : "NO"}`);

  const adminListRes = await fetch(`${BASE_URL}/api/admin/restaurants`, {
    headers: { Cookie: sessionCookie },
  });
  const adminData = await adminListRes.json();
  const foundInAdmin = adminData.restaurants.some((r) => r.id === createdRestaurant.id);
  console.log(`   Found in Admin List: ${foundInAdmin ? "YES" : "NO"}\n`);

  // Step 4: Update Restaurant (PUT /api/admin/restaurants/[id])
  console.log("4. Testing Restaurant Update (PUT /api/admin/restaurants/[id])...");
  const updatePayload = {
    ...createdRestaurant,
    priceForTwo: 950,
    description: "UPDATED: Award-winning gourmet kebabs and biryani.",
    rating: 4.8,
  };

  const updateRes = await fetch(`${BASE_URL}/api/admin/restaurants/${createdRestaurant.id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
    },
    body: JSON.stringify(updatePayload),
  });

  if (!updateRes.ok) {
    throw new Error(`Update failed: ${updateRes.status} ${await updateRes.text()}`);
  }

  const updatedMongoDoc = await collection.findOne({ id: createdRestaurant.id });
  if (!updatedMongoDoc || updatedMongoDoc.priceForTwo !== 950) {
    throw new Error(`FAILURE: MongoDB document was not updated! Price in DB: ${updatedMongoDoc?.priceForTwo}`);
  }
  console.log(`VERIFIED IN MONGODB: Price in DB is ${updatedMongoDoc.priceForTwo}, Rating: ${updatedMongoDoc.rating}\n`);

  // Step 5: Toggle Status (PATCH)
  console.log("5. Testing Status Toggle (PATCH /api/admin/restaurants/[id])...");
  const patchRes = await fetch(`${BASE_URL}/api/admin/restaurants/${createdRestaurant.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
    },
    body: JSON.stringify({ published: false }),
  });

  if (!patchRes.ok) {
    throw new Error(`Patch failed: ${patchRes.status} ${await patchRes.text()}`);
  }

  const patchedMongoDoc = await collection.findOne({ id: createdRestaurant.id });
  if (patchedMongoDoc.published !== false) {
    throw new Error("FAILURE: Published status did not toggle in MongoDB!");
  }
  console.log(`VERIFIED IN MONGODB: Published status is ${patchedMongoDoc.published}\n`);

  // Step 6: Delete Restaurant (DELETE)
  console.log("6. Testing Restaurant Deletion (DELETE /api/admin/restaurants/[id])...");
  const deleteRes = await fetch(`${BASE_URL}/api/admin/restaurants/${createdRestaurant.id}`, {
    method: "DELETE",
    headers: { Cookie: sessionCookie },
  });

  if (!deleteRes.ok) {
    throw new Error(`Delete failed: ${deleteRes.status} ${await deleteRes.text()}`);
  }

  const deletedMongoDoc = await collection.findOne({ id: createdRestaurant.id });
  if (deletedMongoDoc !== null) {
    throw new Error("FAILURE: Document was not deleted from MongoDB!");
  }
  console.log("VERIFIED IN MONGODB: Document successfully deleted from database!\n");

  const finalCount = await collection.countDocuments();
  console.log(`Final restaurants in MongoDB: ${finalCount} (matches initial count: ${finalCount === initialCount})`);

  await client.close();
  console.log("\nALL END-TO-END MONGODB PERSISTENCE TESTS PASSED!");
}

runTest().catch((err) => {
  console.error("\nTest execution failed:", err);
  process.exit(1);
});
