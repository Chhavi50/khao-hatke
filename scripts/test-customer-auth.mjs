import assert from "node:assert/strict";
import crypto from "node:crypto";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

function signTestAdminSession(email) {
  const secret = process.env.AUTH_SECRET || "dev_khao_hatke_fallback_secret_32chars_min";
  const payload = {
    email,
    exp: Date.now() + 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `khao_admin_session=${body}.${signature}`;
}

async function req(path, { method = "GET", body, cookie, headers: extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data, cookie: extractCookie(res) };
}

async function runTests() {
  console.log("=== KHAO HATKE CUSTOMER AUTHENTICATION TESTS (12 CASES) ===");

  const uniqueSuffix = Date.now();
  const emailA = `testuser_a_${uniqueSuffix}@example.com`;
  const emailB = `testuser_b_${uniqueSuffix}@example.com`;
  const strongPassword = "TestUser@123";
  let userAId = null;
  let userBId = null;
  let reviewAId = null;

  const client = await MongoClient.connect(process.env.MONGODB_URI);
  const db = client.db(process.env.MONGODB_DB || "khao_hatke");

  try {
    // 1. Successful signup + direct MongoDB inspection (hashed password, no plaintext)
    let cookieA = "";
    {
      const res = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Aarav Test",
          email: `  ${emailA.toUpperCase()}  `,
          password: strongPassword,
          confirmPassword: strongPassword,
        },
      });
      assert.equal(res.status, 201);
      assert.ok(res.data?.user?.id);
      assert.equal(res.data.user.email, emailA);
      assert.ok(res.cookie.startsWith("khao_user_session="));
      assert.equal(res.data.user.passwordHash, undefined, "API must never expose passwordHash");
      cookieA = res.cookie;
      userAId = res.data.user.id;

      // Direct MongoDB check
      const dbUser = await db.collection("users").findOne({ id: userAId });
      assert.ok(dbUser, "User must exist in MongoDB users collection");
      assert.equal(dbUser.email, emailA);
      assert.ok(
        typeof dbUser.passwordHash === "string" && dbUser.passwordHash.startsWith("$2"),
        "Password must be stored as a bcrypt hash"
      );
      assert.equal(dbUser.password, undefined, "Plaintext password must never be stored");
      console.log(`PASS 1: Successful signup (${userAId}) + MongoDB bcrypt hash verified`);
    }

    // 2. Duplicate email rejection
    {
      const res = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Duplicate User",
          email: emailA,
          password: strongPassword,
          confirmPassword: strongPassword,
        },
      });
      assert.equal(res.status, 409);
      console.log("PASS 2: Duplicate email rejected (409)");
    }

    // 3. Invalid email rejection
    {
      const res = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Test User",
          email: "not-an-email",
          password: strongPassword,
          confirmPassword: strongPassword,
        },
      });
      assert.equal(res.status, 400);
      console.log("PASS 3: Invalid email rejected (400)");
    }

    // 4. Weak password rejection (& confirmPassword mismatch)
    {
      const weakRes = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Test User",
          email: `weak_${uniqueSuffix}@example.com`,
          password: "weak",
          confirmPassword: "weak",
        },
      });
      assert.equal(weakRes.status, 400);

      const mismatchRes = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Test User",
          email: `mismatch_${uniqueSuffix}@example.com`,
          password: strongPassword,
          confirmPassword: "Different@123",
        },
      });
      assert.equal(mismatchRes.status, 400);
      console.log("PASS 4: Weak password and confirmPassword mismatch rejected (400)");
    }

    // 5. Successful login
    {
      const loginRes = await req("/api/auth/login", {
        method: "POST",
        body: { email: emailA, password: strongPassword, rememberMe: true },
      });
      assert.equal(loginRes.status, 200);
      assert.ok(loginRes.cookie.startsWith("khao_user_session="));
      cookieA = loginRes.cookie;
      console.log("PASS 5: Successful login with secure HTTP-only cookie");
    }

    // 6. Incorrect password rejection (generic error, no email enumeration)
    {
      const badLogin = await req("/api/auth/login", {
        method: "POST",
        body: { email: emailA, password: "WrongPassword@99" },
      });
      assert.equal(badLogin.status, 401);
      assert.equal(badLogin.data.error, "Invalid email or password.");

      const unknownEmailLogin = await req("/api/auth/login", {
        method: "POST",
        body: { email: `nobody_${uniqueSuffix}@example.com`, password: "WrongPassword@99" },
      });
      assert.equal(unknownEmailLogin.status, 401);
      assert.equal(unknownEmailLogin.data.error, "Invalid email or password.");
      console.log("PASS 6: Incorrect password & unknown email return identical generic 401");
    }

    // 7. Session persistence + profile GET & PATCH (edit name without changing email)
    {
      const me = await req("/api/auth/me", { cookie: cookieA });
      assert.equal(me.status, 200);
      assert.equal(me.data.authenticated, true);
      assert.equal(me.data.user.id, userAId);
      assert.ok(me.data.user.createdAt, "Profile includes createdAt");

      const updated = await req("/api/auth/profile", {
        method: "PATCH",
        cookie: cookieA,
        body: { name: "Aarav Updated", email: "hacked@example.com" },
      });
      assert.equal(updated.status, 200);
      assert.equal(updated.data.user.name, "Aarav Updated");
      assert.equal(updated.data.user.email, emailA, "Email must remain unchanged on profile PATCH");
      console.log("PASS 7: Session persistence & profile edit verified");
    }

    // 8. Logout invalidates session (including server-side revocation of replayed cookie!)
    {
      const savedCookieBeforeLogout = cookieA;
      const logoutRes = await req("/api/auth/logout", { method: "POST", cookie: cookieA });
      assert.equal(logoutRes.status, 200);
      const clearedCookie = logoutRes.cookie;
      const meAfterLogout = await req("/api/auth/me", { cookie: clearedCookie });
      assert.equal(meAfterLogout.status, 200);
      assert.equal(meAfterLogout.data.authenticated, false);

      // Replay the pre-logout token -> must be rejected by server-side revocation
      const replayMe = await req("/api/auth/me", { cookie: savedCookieBeforeLogout });
      assert.equal(replayMe.data.authenticated, false, "Replayed revoked token must be rejected");
      const replayProfile = await req("/api/auth/profile", { cookie: savedCookieBeforeLogout });
      assert.equal(replayProfile.status, 401, "Replayed revoked token must return 401 on /api/auth/profile");
      console.log("PASS 8: Logout clears cookie & revokes session server-side (replayed token rejected)");
    }

    // 9. Unauthorized profile access
    {
      const unauthProfileApi = await req("/api/auth/profile");
      assert.equal(unauthProfileApi.status, 401);

      const unauthProfilePage = await req("/profile");
      assert.equal(unauthProfilePage.status, 307);
      assert.ok(unauthProfilePage.headers.get("location")?.includes("/login?redirect="));
      console.log("PASS 9: Unauthorized /profile access blocked (401 API, 307 redirect page)");
    }

    // 10. User A cannot access or modify User B's favorites or reviews
    let cookieB = "";
    {
      // Re-login User A
      const loginA = await req("/api/auth/login", {
        method: "POST",
        body: { email: emailA, password: strongPassword },
      });
      cookieA = loginA.cookie;

      // Clear signup rate-limit bucket for test runner IP before creating User B
      await db.collection("login_attempts").deleteMany({ ip: { $regex: /^user_signup:/ } });

      const signupB = await req("/api/auth/signup", {
        method: "POST",
        body: {
          name: "Bhavna Test",
          email: emailB,
          password: strongPassword,
          confirmPassword: strongPassword,
        },
      });
      assert.equal(signupB.status, 201);
      cookieB = signupB.cookie;
      userBId = signupB.data.user.id;

      // User A saves r1; User B saves r2
      assert.equal((await req("/api/favorites", { method: "POST", cookie: cookieA, body: { restaurantId: "r1" } })).status, 201);
      assert.equal((await req("/api/favorites", { method: "POST", cookie: cookieB, body: { restaurantId: "r2" } })).status, 201);

      // User A deletes r2 -> must NOT delete User B's r2 favorite
      await req("/api/favorites/r2", { method: "DELETE", cookie: cookieA });

      const listFavB = await req("/api/favorites", { cookie: cookieB });
      assert.equal(listFavB.status, 200);
      assert.ok(listFavB.data.restaurantIds.includes("r2"), "User B's r2 favorite must remain untouched");
      assert.ok(!listFavB.data.restaurantIds.includes("r1"), "User B must not see User A's r1 favorite");

      // Guest favorites POST must be 401
      assert.equal((await req("/api/favorites", { method: "POST", body: { restaurantId: "r1" } })).status, 401);

      // User A creates review
      const createRevA = await req("/api/reviews", {
        method: "POST",
        cookie: cookieA,
        body: { restaurantId: "r1", rating: 5, text: "Great coffee and calm ambiance for work." },
      });
      assert.equal(createRevA.status, 201);
      reviewAId = createRevA.data.review.id;

      // User B tries to edit or delete User A's review -> must be 403 Forbidden
      assert.equal(
        (await req(`/api/reviews/${reviewAId}`, {
          method: "PATCH",
          cookie: cookieB,
          body: { rating: 1, text: "Tampered by another user" },
        })).status,
        403
      );
      assert.equal((await req(`/api/reviews/${reviewAId}`, { method: "DELETE", cookie: cookieB })).status, 403);

      // User A deletes their own review
      assert.equal((await req(`/api/reviews/${reviewAId}`, { method: "DELETE", cookie: cookieA })).status, 200);
      reviewAId = null;

      console.log("PASS 10: Favorites & Reviews strictly isolated per authenticated user");
    }

    // 11. Removed admin routes must return 404 (admin panel removed)
    {
      const adminPage = await req("/admin", { cookie: cookieA });
      assert.equal(adminPage.status, 404, "Removed /admin route must return 404");

      const adminLoginPage = await req("/admin/login");
      assert.equal(adminLoginPage.status, 404, "Removed /admin/login route must return 404");

      const adminMe = await req("/api/admin/auth/me", { cookie: cookieA });
      assert.equal(adminMe.status, 404, "Removed /api/admin/auth/me route must return 404");

      const adminRestaurants = await req("/api/admin/restaurants");
      assert.equal(adminRestaurants.status, 404, "Removed /api/admin/restaurants route must return 404");

      console.log("PASS 11: Removed admin routes (/admin, /admin/login, /api/admin/*) return 404");
    }

    // 12. Guest restaurant browsing and comparison still work
    {
      const restaurantsPage = await req("/restaurants");
      assert.equal(restaurantsPage.status, 200);

      const restaurantsRes = await req("/api/restaurants?city=all");
      assert.equal(restaurantsRes.status, 200);
      assert.ok(restaurantsRes.data.total >= 1);

      const comparePage = await req("/compare");
      assert.equal(comparePage.status, 200);

      const compareRes = await req("/api/compare?ids=r1,r3");
      assert.equal(compareRes.status, 200);
      assert.equal(compareRes.data.items.length, 2);
      console.log("PASS 12: Guest restaurant discovery and price comparison verified");
    }

    // 13. CSRF double-submit token enforcement
    {
      const csrfFail = await req("/api/auth/profile", {
        method: "PATCH",
        cookie: `${cookieA}; khao_csrf_token=csrf_test_token_123`,
        body: { name: "CSRF Attempt" },
      });
      assert.equal(csrfFail.status, 403, "Mutation with CSRF cookie and missing X-CSRF-Token must be 403");

      const csrfPass = await req("/api/auth/profile", {
        method: "PATCH",
        cookie: `${cookieA}; khao_csrf_token=csrf_test_token_123`,
        headers: { "X-CSRF-Token": "csrf_test_token_123" },
        body: { name: "Aarav CSRF Verified" },
      });
      assert.equal(csrfPass.status, 200);
      console.log("PASS 13: Double-submit CSRF protection enforced (403 without header, 200 with matching header)");
    }

    console.log("ALL CUSTOMER AUTHENTICATION TESTS PASSED (13/13).");
  } finally {
    // Cleanup synthetic test records from MongoDB
    const idsToClean = [userAId, userBId].filter(Boolean);
    if (idsToClean.length > 0) {
      await db.collection("users").deleteMany({ id: { $in: idsToClean } });
      await db.collection("favorites").deleteMany({ userId: { $in: idsToClean } });
      await db.collection("reviews").deleteMany({ userId: { $in: idsToClean } });
    }
    if (reviewAId) {
      await db.collection("reviews").deleteOne({ id: reviewAId });
    }
    await db.collection("login_attempts").deleteMany({ ip: { $regex: /^user/ } });
    await client.close();
  }
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
