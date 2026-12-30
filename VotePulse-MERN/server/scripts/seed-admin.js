import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../models/user.model.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';

dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true });

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.ADMIN_NAME?.trim();
const password = process.env.ADMIN_PASSWORD;
if (!process.env.MONGODB_URI || !email || !name || !password) {
  console.error('Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in the environment before seeding.');
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2 || name.length > 100 || password.length < 16 || password.length > 72) {
  console.error('Admin email, name, or password does not meet the required format and length.');
  process.exit(1);
}

try {
  await connectDatabase(process.env.MONGODB_URI);
  const existing = await User.findOne({ email }).select('+passwordHash');
  if (existing) {
    if (existing.role === 'admin') {
      console.error('This email already belongs to an admin. No changes were made.');
    } else {
      console.error('This email belongs to an existing voter. Use another email; no account was changed.');
      process.exitCode = 1;
    }
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ name, email, passwordHash, role: 'admin' });
    console.log('Initial admin account created. Remove ADMIN_PASSWORD from the environment now.');
  }
} catch {
  console.error('Admin seed failed. Check database connectivity and configuration.');
  process.exitCode = 1;
} finally {
  await disconnectDatabase().catch(() => {});
}

