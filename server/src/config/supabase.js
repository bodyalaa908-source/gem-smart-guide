import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Server-side only. Never expose the service role key to the client.
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
export const BUCKET = env.SUPABASE_BUCKET;
