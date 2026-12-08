import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { claimNext, processScan } from '../services/scanProcessor.js';

let timer = null;
let running = false;

export async function drainQueue() {
  if (running) return;
  running = true;
  try {
    for (let job = await claimNext(); job; job = await claimNext()) await processScan(job.id);
  } catch (e) { console.error('worker error', e.message); }
  finally { running = false; }
}

export async function startWorker(intervalMs = 3000) {
  // Scans stuck in "processing" (server restarted mid-job) go back to the queue.
  await query(`UPDATE hieroglyphic_scans SET status='queued' WHERE status='processing' AND updated_at < now() - interval '10 minutes'`);
  timer = setInterval(drainQueue, intervalMs);
  drainQueue();
}
export const stopWorker = () => timer && clearInterval(timer);
export const wakeWorker = () => { if (env.NODE_ENV !== 'test') setImmediate(drainQueue); };
