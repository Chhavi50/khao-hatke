import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key);

async function runHealthCheck() {
  console.log("🔍 Checking Supabase connection...");
  console.log(`📡 URL: ${url}`);
  console.log("----------------------------------------");

  let allOk = true;

  // 1. Auth check
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.log(`❌ Auth Service: Error (${error.message})`);
      allOk = false;
    } else {
      console.log("✅ Auth Service: Connected & operational");
    }
  } catch (err) {
    console.log(`❌ Auth Service: Connection failed (${err.message})`);
    allOk = false;
  }

  // 2. Storage check
  try {
    const { data, error } = await supabase.storage.listBuckets();
    if (error) {
      console.log(`❌ Storage Service: Error (${error.message})`);
    } else {
      console.log(`✅ Storage Service: Connected (${data.length} buckets found)`);
    }
  } catch (err) {
    console.log(`❌ Storage Service: Connection failed (${err.message})`);
  }

  // 3. Database / PostgREST check
  try {
    const { error, status } = await supabase.from("restaurants").select("id").limit(1);
    if (!error) {
      console.log("✅ Database Service: 'restaurants' table found and accessible");
    } else if (error.code === "PGRST205") {
      console.log("⚠️  Database Service: Connected to Supabase, but table 'restaurants' does not exist yet (PGRST205)");
    } else {
      console.log(`ℹ️  Database Service response: [${status}] ${error.message}`);
    }
  } catch (err) {
    console.log(`❌ Database Service: Connection failed (${err.message})`);
  }

  console.log("----------------------------------------");
  console.log(allOk ? "🎉 Supabase client is configured and working!" : "⚠️  Some services reported issues.");
}

runHealthCheck();
