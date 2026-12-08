import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';

// Public bucket  -> exhibit images and audio guides (museum content, publicly readable)
// Private bucket -> visitor uploads (hieroglyph photos), only reachable through signed URLs
const memory = new Map(); // used when STORAGE_DRIVER=memory (automated tests)
let client;
const sb = () => (client ??= createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }));
const bucketOf = (scope) => (scope === 'private' ? env.SUPABASE_PRIVATE_BUCKET : env.SUPABASE_BUCKET);

export async function ensureBuckets() {
  if (env.STORAGE_DRIVER === 'memory') return;
  const { data, error } = await sb().storage.listBuckets();
  if (error) throw error;
  const have = new Set(data.map((b) => b.name));
  for (const [name, isPublic] of [[env.SUPABASE_BUCKET, true], [env.SUPABASE_PRIVATE_BUCKET, false]]) {
    if (!have.has(name)) {
      const r = await sb().storage.createBucket(name, { public: isPublic });
      if (r.error) throw r.error;
      console.log(`created storage bucket "${name}" (${isPublic ? 'public' : 'private'})`);
    } else if (data.find((b) => b.name === name).public !== isPublic) {
      // A public bucket that was created private makes every artifact image 404/400 in the browser.
      const r = await sb().storage.updateBucket(name, { public: isPublic });
      if (r.error) throw r.error;
      console.log(`storage bucket "${name}" is now ${isPublic ? 'public' : 'private'}`);
    }
  }
}

export async function upload(scope, path, buffer, contentType) {
  if (env.STORAGE_DRIVER === 'memory') { memory.set(`${scope}:${path}`, { buffer, contentType }); return path; }
  const { error } = await sb().storage.from(bucketOf(scope)).upload(path, buffer, { contentType, upsert: true });
  if (error) {
    console.error('storage upload failed:', bucketOf(scope), path, error.message);
    throw new HttpError(502, `Image storage failed: ${error.message}`); // surfaces the real cause (bucket missing, bad key...) to the admin
  }
  return path;
}

export async function download(scope, path) {
  if (env.STORAGE_DRIVER === 'memory') {
    const f = memory.get(`${scope}:${path}`);
    if (!f) throw new Error('Not found in memory storage');
    return f.buffer;
  }
  const { data, error } = await sb().storage.from(bucketOf(scope)).download(path);
  if (error) throw error;
  return Buffer.from(await data.arrayBuffer());
}

export async function remove(scope, paths) {
  const list = (Array.isArray(paths) ? paths : [paths]).filter(Boolean);
  if (!list.length) return;
  if (env.STORAGE_DRIVER === 'memory') { list.forEach((p) => memory.delete(`${scope}:${p}`)); return; }
  const { error } = await sb().storage.from(bucketOf(scope)).remove(list);
  if (error) console.error('storage remove failed', error.message);
}

// Public bucket URL: built locally, no network call.
export const publicUrl = (path) => {
  if (!path) return null;
  if (env.STORAGE_DRIVER === 'memory') return `memory://public/${path}`;
  return `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${path}`;
};

export async function signedUrl(path, ttlSeconds = 3600) {
  if (!path) return null;
  if (env.STORAGE_DRIVER === 'memory') return `memory://private/${path}`;
  const { data, error } = await sb().storage.from(env.SUPABASE_PRIVATE_BUCKET).createSignedUrl(path, ttlSeconds);
  if (error) return null;
  return data.signedUrl;
}
