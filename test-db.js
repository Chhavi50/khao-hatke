require("dotenv").config({ path: ".env.local" });
const { MongoClient } = require("mongodb");

async function testConnection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Connection failed: MONGODB_URI is not defined.");
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    await client.db(process.env.MONGODB_DB || "khao_hatke").command({ ping: 1 });
    console.log("MongoDB connected successfully!");
  } catch (error) {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

testConnection();
