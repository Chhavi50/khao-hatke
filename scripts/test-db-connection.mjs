import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load .env.local manually for this standalone script
function loadEnvLocal() {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local file not found in project root.');
  }

  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    // Strip surrounding quotes if present
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function testConnection() {
  try {
    loadEnvLocal();

    const uri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB || 'khao_hatke';

    if (!uri) {
      console.error('❌ MONGODB_URI is not defined in .env.local');
      process.exit(1);
    }

    console.log('⏳ Connecting to MongoDB Atlas cluster...');
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });

    await client.connect();
    console.log('✅ Connected successfully to Atlas cluster!');

    const db = client.db(dbName);
    console.log(`⏳ Pinging database "${dbName}"...`);
    const pingResult = await db.command({ ping: 1 });

    if (pingResult.ok === 1) {
      console.log('✅ Ping successful! Database responded with ok: 1');
    }

    const collections = await db.listCollections().toArray();
    console.log(`📋 Existing collections in "${dbName}":`, collections.map(c => c.name));

    await client.close();
    console.log('🔒 Connection closed cleanly.');
  } catch (error) {
    console.error('❌ MongoDB Connection Test Failed:');
    // Sanitized error output - never leak full URI or password in error messages
    const safeMessage = error?.message ? error.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/i, 'mongodb+srv://***:***@') : String(error);
    console.error('Error detail:', safeMessage);
    process.exit(1);
  }
}

testConnection();
