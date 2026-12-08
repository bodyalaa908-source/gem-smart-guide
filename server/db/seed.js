import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seeds');

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
  await pool.query(fs.readFileSync(path.join(dir, f), 'utf8'));
  console.log('seeded', f);
}

// Super admin comes from environment variables: no password is ever hardcoded.
const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Super Admin' } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  if (ADMIN_PASSWORD.length < 12) {
    console.error('ADMIN_PASSWORD must be at least 12 characters');
    process.exit(1);
  }
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const r = await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role_id)
     SELECT $1, $2, $3, id FROM roles WHERE name = 'super_admin'
     ON CONFLICT (lower(email)) DO NOTHING`,
    [ADMIN_EMAIL, hash, ADMIN_NAME]
  );
  console.log(r.rowCount ? `created super admin ${ADMIN_EMAIL}` : 'super admin already exists');
} else {
  console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping super admin creation');
}

// Demo accounts for graders / presentations (one per role). Created only when SEED_DEMO_USERS=true.
// The password comes from DEMO_PASSWORD (min 12 chars); nothing is hardcoded here. Never enable this on a real production site.
if (process.env.SEED_DEMO_USERS === 'true') {
  const pw = process.env.DEMO_PASSWORD;
  if (!pw || pw.length < 12) {
    console.error('SEED_DEMO_USERS=true needs DEMO_PASSWORD (at least 12 characters)');
    process.exit(1);
  }
  const hash = await bcrypt.hash(pw, 12);
  for (const [email, name, role] of [
    ['staff@gem-demo.test', 'Demo Staff', 'staff'],
    ['visitor@gem-demo.test', 'Demo Visitor', 'visitor'],
    ['admin@gem-demo.test', 'Demo Admin', 'super_admin'],
  ]) {
    const r = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, role_id) SELECT $1, $2, $3, id FROM roles WHERE name = $4
       ON CONFLICT (lower(email)) DO NOTHING`, [email, hash, name, role]);
    console.log(r.rowCount ? `created demo ${role}: ${email}` : `demo ${role} already exists: ${email}`);
  }
}

await pool.end();
