import { NextRequest, NextResponse } from "next/server";
import { checkRequestAdminAuth } from "@/lib/admin-auth";
import { getUsersCollection, isMongoConfigured, withTimeout } from "@/lib/mongodb";
import { getAllAdminRestaurants } from "@/lib/db-restaurants";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = checkRequestAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const restaurants = await getAllAdminRestaurants();

    if (!isMongoConfigured()) {
      return NextResponse.json({
        totalAccounts: 0,
        loggedInAccounts: 0,
        activeLast24h: 0,
        totalRestaurants: restaurants.length,
        recentUsers: [],
      });
    }

    const usersCol = await withTimeout(getUsersCollection(), 4000);
    const allUsers = await usersCol
      .find(
        { isVerified: true },
        {
          projection: {
            _id: 0,
            id: 1,
            name: 1,
            email: 1,
            createdAt: 1,
            lastLoginAt: 1,
          },
        }
      )
      .sort({ lastLoginAt: -1, createdAt: -1 })
      .toArray();

    const nowMs = Date.now();
    const dayAgoMs = nowMs - 24 * 60 * 60 * 1000;

    const loggedInAccounts = allUsers.filter((u) => Boolean(u.lastLoginAt)).length;
    const activeLast24h = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt).getTime() >= dayAgoMs
    ).length;

    return NextResponse.json({
      totalAccounts: allUsers.length,
      loggedInAccounts,
      activeLast24h,
      totalRestaurants: restaurants.length,
      recentUsers: allUsers.slice(0, 20),
    });
  } catch (error) {
    console.error("[GET /api/admin/stats] Error:", (error as Error).message);
    return NextResponse.json({ error: "Failed to load admin stats." }, { status: 500 });
  }
}
