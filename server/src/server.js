import http from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { initSockets, closeSockets } from './sockets/index.js';
import { ensureBuckets } from './services/storage.js';
import { startWorker, stopWorker } from './jobs/scanWorker.js';

const server = http.createServer(app);
initSockets(server);

try { await ensureBuckets(); } catch (e) { console.error('Storage setup failed (uploads will not work):', e.message); }
try { await startWorker(); } catch (e) { console.error('Worker failed to start (database unreachable?):', e.message); }

server.listen(env.PORT, () => console.log(`API running on :${env.PORT}  |  docs: /api/docs`));

const shutdown = async () => {
  stopWorker(); closeSockets();
  server.close(async () => { await pool.end(); process.exit(0); });
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
