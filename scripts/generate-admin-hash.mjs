import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const password = process.argv[2] || 'Admin@KhaoHatke2026';
const saltRounds = 12;

console.log('--- Khao Hatke Admin Credentials Generator ---');
console.log(`Generating secure hash for password: "${password}"`);

const hash = await bcrypt.hash(password, saltRounds);
const authSecret = crypto.randomBytes(32).toString('hex');

console.log('\nCopy these into your .env.local:');
console.log('----------------------------------------------------');
console.log('ADMIN_EMAIL=admin@khaohatke.com');
console.log(`ADMIN_PASSWORD_HASH=${hash}`);
console.log(`AUTH_SECRET=${authSecret}`);
console.log('----------------------------------------------------');
console.log('\n(You can pass any custom password as an argument, e.g.:');
console.log(' node scripts/generate-admin-hash.mjs "MyCustomSecurePassword123!")\n');
