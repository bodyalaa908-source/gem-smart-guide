import request from 'supertest';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { app } from '../src/app.js';
import { pool, query } from '../src/config/db.js';

export const startedAt = new Date(Date.now() - 1000);
export const uniq = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
export const agent = () => request.agent(app);
export const H = { 'X-Requested-With': 'gem-web' };

export const post = (a, url, body) => a.post(url).set(H).send(body);
export const put = (a, url, body) => a.put(url).set(H).send(body);
export const patch = (a, url, body) => a.patch(url).set(H).send(body);
export const del = (a, url) => a.delete(url).set(H);

// Creates a user directly in the DB with the given role, and returns a logged-in agent.
export async function userAgent(role = 'visitor') {
  const email = `test_${role}_${uniq()}@example.test`;
  const password = 'TestPassw0rd!';
  const hash = await bcrypt.hash(password, 4);
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, full_name, role_id) SELECT $1,$2,$3,id FROM roles WHERE name=$4 RETURNING id`,
    [email, hash, `Test ${role}`, role]);
  const a = agent();
  const r = await post(a, '/api/v1/auth/login', { email, password });
  if (r.status !== 200) throw new Error('login failed in test helper: ' + r.status);
  return { a, email, password, id: rows[0].id, cookie: r.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ') };
}

export const pngBuffer = () => sharp({ create: { width: 400, height: 300, channels: 3, background: '#8a7a55' } }).png().toBuffer();
export const mp3Buffer = () => Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40, 1)]);

export async function cleanup() {
  await query(`DELETE FROM users WHERE email LIKE 'test\\_%@example.test'`);
  await query(`DELETE FROM exhibits WHERE slug LIKE 'test-%'`);
  await query(`DELETE FROM faqs WHERE question_en LIKE 'TEST %'`);
  await query(`DELETE FROM contact_messages WHERE email LIKE '%@example.test'`);
  await query(`DELETE FROM search_logs WHERE created_at >= $1`, [startedAt]);
  await query(`DELETE FROM user_activity WHERE created_at >= $1`, [startedAt]);
}
export const closeDb = () => pool.end();
