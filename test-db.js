
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");

async function testConnection() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Atlas connected successfully!");
    await mongoose.disconnect();
  } catch (error) {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
  }
}

testConnection();
