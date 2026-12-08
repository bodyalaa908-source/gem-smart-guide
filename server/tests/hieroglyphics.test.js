import http from 'node:http';
import { io as ioClient } from 'socket.io-client';
import { app } from '../src/app.js';
import { initSockets, closeSockets } from '../src/sockets/index.js';
import { drainQueue } from '../src/jobs/scanWorker.js';
import { agent, post, patch, del, userAgent, pngBuffer, cleanup, closeDb, H } from './helpers.js';

let server, port;
beforeAll(async () => {
  server = http.createServer(app);
  initSockets(server);
  await new Promise((r) => server.listen(0, r));
  port = server.address().port;
});
afterAll(async () => { closeSockets(); server.close(); await cleanup(); await closeDb(); });

const upload = async (u) => u.a.post('/api/v1/hieroglyphics/scans').set(H).attach('file', await pngBuffer(), { filename: 'wall.png', contentType: 'image/png' });

describe('hieroglyphics translator pipeline', () => {
  test('uploading requires login and a real image', async () => {
    expect((await agent().post('/api/v1/hieroglyphics/scans').set(H)).status).toBe(401);
    const v = await userAgent('visitor');
    const noFile = await v.a.post('/api/v1/hieroglyphics/scans').set(H);
    expect(noFile.status).toBe(400);
    const fake = await v.a.post('/api/v1/hieroglyphics/scans').set(H).attach('file', Buffer.from('not really a png, just text'), { filename: 'a.png', contentType: 'image/png' });
    expect(fake.status).toBe(400);
  });

  test('without a configured recogniser, nothing is invented: scan goes to human review', async () => {
    const v = await userAgent('visitor');
    const up = await upload(v);
    expect(up.status).toBe(202);
    expect(up.body.status).toBe('queued');
    await drainQueue(); // the background job
    const r = await v.a.get(`/api/v1/hieroglyphics/scans/${up.body.id}`);
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('needs_review');
    expect(r.body.quality_warning).toBe('recognition_unavailable');
    expect(r.body.symbols).toEqual([]);
    expect(r.body.translation).toMatchObject({ provider: 'unavailable', is_prototype: true, status: 'pending_review', translation_en: null, translation_ar: null });
    expect(r.body.sources.length).toBeGreaterThan(0);
    expect(r.body.original_url).toBeTruthy();
  });

  test('scans are private: other visitors get 404, staff can open, owner can save and delete', async () => {
    const owner = await userAgent('visitor');
    const other = await userAgent('visitor');
    const staff = await userAgent('staff');
    const { body } = await upload(owner);
    expect((await other.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).status).toBe(404);
    expect((await patch(other.a, `/api/v1/hieroglyphics/scans/${body.id}/save`, { saved: true })).status).toBe(404);
    expect((await del(other.a, `/api/v1/hieroglyphics/scans/${body.id}`)).status).toBe(404);
    expect((await staff.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).status).toBe(200);
    expect((await patch(owner.a, `/api/v1/hieroglyphics/scans/${body.id}/save`, { saved: true })).body.is_saved).toBe(true);
    const hist = await owner.a.get('/api/v1/hieroglyphics/scans?saved=1');
    expect(hist.body.meta.total).toBe(1);
    expect((await del(owner.a, `/api/v1/hieroglyphics/scans/${body.id}`)).status).toBe(204);
    expect((await owner.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).status).toBe(404);
  });

  test('staff review: correction approves, user is notified in real time (WebSocket)', async () => {
    const owner = await userAgent('visitor');
    const staff = await userAgent('staff');
    const socket = ioClient(`http://localhost:${port}`, { extraHeaders: { cookie: owner.cookie }, transports: ['websocket'] });
    await new Promise((res, rej) => { socket.on('connect', res); socket.on('connect_error', rej); });
    const got = new Promise((res) => socket.on('translation:reviewed', res));

    const { body } = await upload(owner);
    await drainQueue();
    const scan = (await owner.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).body;

    // visitors cannot review; approving an empty machine result is refused
    expect((await post(owner.a, `/api/v1/translations/${scan.translation.id}/review`, { decision: 'approved' })).status).toBe(403);
    expect((await post(staff.a, `/api/v1/translations/${scan.translation.id}/review`, { decision: 'approved' })).status).toBe(400);
    expect((await post(staff.a, `/api/v1/translations/${scan.translation.id}/review`, { decision: 'corrected' })).status).toBe(400);

    const queue = await staff.a.get('/api/v1/translations/review-queue');
    expect(queue.body.data.some((q) => q.id === scan.translation.id)).toBe(true);

    const ok = await post(staff.a, `/api/v1/translations/${scan.translation.id}/review`, {
      decision: 'corrected', corrected_en: 'Manually read by an expert.', corrected_ar: 'قراءة يدوية من مختص.', notes: 'checked against the object' });
    expect(ok.status).toBe(200);
    expect(await got).toMatchObject({ scanId: body.id, status: 'approved' });
    socket.close();

    const after = (await owner.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).body;
    expect(after.status).toBe('completed');
    expect(after.translation.status).toBe('approved');
    expect(after.translation.translation_ar).toBe('قراءة يدوية من مختص.');
    expect(after.reviews[0].decision).toBe('corrected');
  });

  test('rejected translations are hidden from the visitor', async () => {
    const owner = await userAgent('visitor');
    const staff = await userAgent('staff');
    const { body } = await upload(owner);
    await drainQueue();
    const scan = (await owner.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).body;
    await post(staff.a, `/api/v1/translations/${scan.translation.id}/review`, { decision: 'rejected', notes: 'unreadable' });
    const after = (await owner.a.get(`/api/v1/hieroglyphics/scans/${body.id}`)).body;
    expect(after.translation.status).toBe('rejected');
    expect(after.translation.translation_en).toBeNull();
  });

  test('symbol dictionary: public read, staff-only write, Gardiner code format enforced', async () => {
    const list = await agent().get('/api/v1/hieroglyphics/symbols?sign_type=uniliteral&limit=50');
    expect(list.body.meta.total).toBeGreaterThanOrEqual(23);
    expect(list.body.data.every((s) => s.review_status === 'pending' || s.review_status === 'verified')).toBe(true);
    const v = await userAgent('visitor');
    expect((await post(v.a, '/api/v1/hieroglyphics/symbols', { gardiner_code: 'Z9', sign_type: 'other' })).status).toBe(403);
    const staff = await userAgent('staff');
    expect((await post(staff.a, '/api/v1/hieroglyphics/symbols', { gardiner_code: 'not a code', sign_type: 'other' })).status).toBe(400);
    expect((await post(staff.a, '/api/v1/hieroglyphics/symbols', { gardiner_code: 'G1', sign_type: 'uniliteral' })).status).toBe(409);
  });
});
