import { agent, post, put, patch, del, userAgent, uniq, cleanup, closeDb, H } from './helpers.js';

afterAll(async () => { await cleanup(); await closeDb(); });

describe('health & security basics', () => {
  test('GET /api/health reports database connectivity', async () => {
    const r = await agent().get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: 'ok', database: 'connected' });
  });
  test('state-changing requests without the CSRF header are rejected', async () => {
    const r = await agent().post('/api/v1/contact').send({});
    expect(r.status).toBe(403);
  });
  test('Swagger JSON documents the versioned API', async () => {
    const r = await agent().get('/api/openapi.json');
    expect(r.body.paths['/api/v1/exhibits']).toBeDefined();
  });
});

describe('authentication', () => {
  const email = `test_reg_${uniq()}@example.test`;
  test('register creates a visitor, sets an HTTP-only cookie and never returns the hash', async () => {
    const a = agent();
    const r = await post(a, '/api/v1/auth/register', { email, password: 'LongEnough1', full_name: 'Test Reg', preferred_lang: 'ar' });
    expect(r.status).toBe(201);
    expect(r.body.user).toMatchObject({ email, role: 'visitor', preferred_lang: 'ar' });
    expect(JSON.stringify(r.body)).not.toMatch(/hash|password/i);
    expect(r.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    const me = await a.get('/api/v1/auth/me');
    expect(me.body.user.email).toBe(email);
  });
  test('duplicate email (case-insensitive) is rejected with 409', async () => {
    const r = await post(agent(), '/api/v1/auth/register', { email: email.toUpperCase(), password: 'LongEnough1', full_name: 'Dup User' });
    expect(r.status).toBe(409);
  });
  test('weak password and bad email fail validation', async () => {
    const r = await post(agent(), '/api/v1/auth/register', { email: 'nope', password: '123', full_name: 'X' });
    expect(r.status).toBe(400);
    expect(r.body.details).toBeDefined();
  });
  test('wrong password gives 401 with a generic message', async () => {
    const r = await post(agent(), '/api/v1/auth/login', { email, password: 'WrongPassword1' });
    expect(r.status).toBe(401);
    expect(r.body.error).toBe('Invalid email or password');
  });
  test('/auth/me requires authentication', async () => {
    expect((await agent().get('/api/v1/auth/me')).status).toBe(401);
  });
});

describe('role-based authorization (enforced on the backend)', () => {
  test('visitor and anonymous users cannot create exhibits', async () => {
    const v = await userAgent('visitor');
    expect((await post(v.a, '/api/v1/exhibits', { slug: 'test-x', name_en: 'X', name_ar: 'س' })).status).toBe(403);
    expect((await post(agent(), '/api/v1/exhibits', { slug: 'test-x', name_en: 'X', name_ar: 'س' })).status).toBe(401);
  });
  test('staff cannot manage users or roles; super admin can, but not on themselves', async () => {
    const staff = await userAgent('staff');
    const admin = await userAgent('super_admin');
    const target = await userAgent('visitor');
    expect((await staff.a.get('/api/v1/users')).status).toBe(403);
    expect((await patch(staff.a, `/api/v1/users/${target.id}`, { role: 'super_admin' })).status).toBe(403);
    const ok = await patch(admin.a, `/api/v1/users/${target.id}`, { role: 'staff' });
    expect(ok.status).toBe(200);
    expect(ok.body.role).toBe('staff');
    expect((await patch(admin.a, `/api/v1/users/${admin.id}`, { role: 'visitor' })).status).toBe(400);
  });
  test('a deactivated user loses access immediately', async () => {
    const admin = await userAgent('super_admin');
    const v = await userAgent('visitor');
    expect((await v.a.get('/api/v1/auth/me')).status).toBe(200);
    await patch(admin.a, `/api/v1/users/${v.id}`, { is_active: false });
    expect((await v.a.get('/api/v1/auth/me')).status).toBe(401);
  });
  test('dashboard stats are staff-only', async () => {
    const v = await userAgent('visitor');
    expect((await v.a.get('/api/v1/admin/stats')).status).toBe(403);
    const staff = await userAgent('staff');
    const r = await staff.a.get('/api/v1/admin/stats');
    expect(r.status).toBe(200);
    expect(r.body.totals).toEqual(expect.objectContaining({ artifacts: expect.any(Number), faqs: expect.any(Number), scans: expect.any(Number) }));
    expect(r.body.searchesPerDay).toHaveLength(14);
  });
});

describe('exhibits: CRUD, bilingual content, pagination, filtering', () => {
  const slug = `test-${uniq()}`;
  let staff, id;
  beforeAll(async () => { staff = await userAgent('staff'); });

  test('staff creates a bilingual exhibit; invalid input is rejected', async () => {
    expect((await post(staff.a, '/api/v1/exhibits', { slug: 'Bad Slug!', name_en: 'X', name_ar: 'س' })).status).toBe(400);
    const r = await post(staff.a, '/api/v1/exhibits', {
      slug, name_en: 'Test Scarab', name_ar: 'جعران اختبار', description_en: 'A test scarab.', description_ar: 'جعران للاختبار.',
      period_en: 'New Kingdom', status: 'published', is_featured: true });
    expect(r.status).toBe(201);
    id = r.body.id;
    expect(r.body.name_ar).toBe('جعران اختبار'); // Arabic round-trips through the database intact
  });
  test('drafts are hidden from the public, visible to staff', async () => {
    const d = await post(staff.a, '/api/v1/exhibits', { slug: `${slug}-draft`, name_en: 'Hidden Draft', name_ar: 'مسودة', status: 'draft' });
    expect((await agent().get(`/api/v1/exhibits/${slug}-draft`)).status).toBe(404);
    expect((await staff.a.get(`/api/v1/exhibits/${slug}-draft`)).status).toBe(200);
    const list = await agent().get('/api/v1/exhibits?q=Hidden%20Draft');
    expect(list.body.data).toHaveLength(0);
    expect(d.status).toBe(201);
  });
  test('list supports search, sorting and server-side pagination meta', async () => {
    const r = await agent().get('/api/v1/exhibits?q=Test%20Scarab&sort=name&limit=5&page=1');
    expect(r.status).toBe(200);
    expect(r.body.meta).toMatchObject({ page: 1, limit: 5 });
    expect(r.body.data.some((e) => e.slug === slug)).toBe(true);
    const bad = await agent().get('/api/v1/exhibits?sort=drop_table&limit=500');
    expect(bad.status).toBe(400);
  });
  test('detail returns both languages and counts views', async () => {
    const a = await agent().get(`/api/v1/exhibits/${slug}`);
    expect(a.body).toMatchObject({ name_en: 'Test Scarab', name_ar: 'جعران اختبار' });
    const b = await agent().get(`/api/v1/exhibits/${id}`);
    expect(b.body.view_count).toBe(a.body.view_count + 1);
  });
  test('image upload validates real file content', async () => {
    const fake = await staff.a.post(`/api/v1/exhibits/${id}/images`).set(H).attach('file', Buffer.from('<?php echo 1; ?> not an image at all'), { filename: 'x.png', contentType: 'image/png' });
    expect(fake.status).toBe(400);
    const wrongType = await staff.a.post(`/api/v1/exhibits/${id}/images`).set(H).attach('file', Buffer.from('hello world, plain text'), { filename: 'x.txt', contentType: 'text/plain' });
    expect(wrongType.status).toBe(400);
    const { pngBuffer } = await import('./helpers.js');
    const ok = await staff.a.post(`/api/v1/exhibits/${id}/images`).set(H).attach('file', await pngBuffer(), { filename: 'a.png', contentType: 'image/png' }).field('alt_en', 'Scarab');
    expect(ok.status).toBe(201);
    expect(ok.body.is_primary).toBe(true);
    const detail = await agent().get(`/api/v1/exhibits/${slug}`);
    expect(detail.body.images).toHaveLength(1);
  });
  test('audio guide upload (per language) and QR code resolve to the real exhibit', async () => {
    const { mp3Buffer } = await import('./helpers.js');
    const au = await staff.a.post(`/api/v1/audio/exhibit/${id}`).set(H).attach('file', mp3Buffer(), { filename: 'a.mp3', contentType: 'audio/mpeg' }).field('lang', 'ar');
    expect(au.status).toBe(201);
    const qr = await post(staff.a, `/api/v1/qr/exhibit/${id}`, {});
    expect(qr.status).toBe(201);
    const resolved = await agent().get(`/api/v1/qr/resolve/${qr.body.code}`);
    expect(resolved.body).toMatchObject({ exhibit_id: id, slug, path: `/exhibits/${slug}` });
    const png = await staff.a.get(`/api/v1/qr/exhibit/${id}/image`);
    expect(png.headers['content-type']).toMatch(/image\/png/);
    expect((await agent().get('/api/v1/qr/resolve/' + 'a'.repeat(16))).status).toBe(404);
    const detail = await agent().get(`/api/v1/exhibits/${slug}`);
    expect(detail.body.audio[0].lang).toBe('ar');
  });
  test('staff can update and delete', async () => {
    expect((await put(staff.a, `/api/v1/exhibits/${id}`, { is_featured: false })).body.is_featured).toBe(false);
    expect((await del(staff.a, `/api/v1/exhibits/${id}`)).status).toBe(204);
    expect((await agent().get(`/api/v1/exhibits/${slug}`)).status).toBe(404);
  });
});

describe('search (database-backed, bilingual, logged)', () => {
  test('finds seeded exhibits by Arabic or English text and logs the search', async () => {
    const q = `ztest${uniq()}`;
    const empty = await agent().get(`/api/v1/search?q=${q}`);
    expect(empty.body).toMatchObject({ total: 0, results: [] });
    const en = await agent().get('/api/v1/search?q=Tutankhamun&lang=en');
    const ar = await agent().get('/api/v1/search?q=' + encodeURIComponent('رمسيس') + '&lang=ar');
    expect(en.body.results.some((r) => r.type === 'exhibit')).toBe(true);
    expect(ar.body.results.some((r) => r.url === '/exhibits/colossal-statue-ramesses-ii')).toBe(true);
    const staff = await userAgent('staff');
    const stats = await staff.a.get('/api/v1/admin/stats');
    expect(stats.body.topSearches.some((s) => s.query === q)).toBe(true);
  });
  test('rejects empty queries, supports category filter, suggestions and popular', async () => {
    expect((await agent().get('/api/v1/search?q=')).status).toBe(400);
    const faq = await agent().get('/api/v1/search?q=tickets&category=faqs');
    expect(faq.body.results.every((r) => r.type === 'faq')).toBe(true);
    const s = await agent().get('/api/v1/search/suggest?q=tut');
    expect(s.body.suggestions.some((x) => /tutankhamun/i.test(x.text))).toBe(true);
    expect((await agent().get('/api/v1/search/popular')).body.popular).toBeInstanceOf(Array);
  });
  test('LIKE wildcards in user input are escaped, not interpreted', async () => {
    const r = await agent().get('/api/v1/search?q=' + encodeURIComponent('%'));
    expect(r.body.total).toBe(0);
  });
});

describe('FAQs, visitor info and contact', () => {
  test('staff manages FAQs; public can filter by category slug and sees only published', async () => {
    const staff = await userAgent('staff');
    const cat = (await agent().get('/api/v1/categories?type=faq')).body.data.find((c) => c.slug === 'general');
    const created = await post(staff.a, '/api/v1/faqs', { category_id: cat.id, question_en: 'TEST visible?', question_ar: 'سؤال', answer_en: 'Yes', answer_ar: 'نعم' });
    const hidden = await post(staff.a, '/api/v1/faqs', { category_id: cat.id, question_en: 'TEST hidden?', question_ar: 'مخفي', answer_en: 'No', answer_ar: 'لا', is_published: false });
    expect([created.status, hidden.status]).toEqual([201, 201]);
    const list = await agent().get('/api/v1/faqs?category=general&limit=100');
    const qs = list.body.data.map((f) => f.question_en);
    expect(qs).toContain('TEST visible?');
    expect(qs).not.toContain('TEST hidden?');
    const all = await staff.a.get('/api/v1/faqs?all=1&q=TEST%20hidden');
    expect(all.body.data).toHaveLength(1);
  });
  test('unverified visitor information is flagged, never presented as verified', async () => {
    const r = await agent().get('/api/v1/visitor-info?info_key=tickets');
    expect(r.body.data[0].needs_verification).toBe(true);
  });
  test('contact form validates, stores, and ignores bots (honeypot)', async () => {
    const ok = await post(agent(), '/api/v1/contact', { name: 'Test User', email: `c_${uniq()}@example.test`, subject: 'Hello', message: 'This is a test message.' });
    expect(ok.status).toBe(201);
    expect((await post(agent(), '/api/v1/contact', { name: 'T', email: 'bad', subject: 'x', message: 'short' })).status).toBe(400);
    expect((await post(agent(), '/api/v1/contact', { name: 'Bot Bot', email: 'b@example.test', subject: 'Spam!', message: 'buy buy buy buy', website: 'http://spam' })).status).toBe(400);
  });
});

describe('favorites (many-to-many users <-> exhibits)', () => {
  let staff, ex1, ex2, draft;
  beforeAll(async () => {
    staff = await userAgent('staff');
    const mk = async (suffix, status) => (await post(staff.a, '/api/v1/exhibits', { slug: `test-fav-${suffix}-${uniq()}`, name_en: `Fav ${suffix}`, name_ar: 'مفضلة', status })).body.id;
    [ex1, ex2, draft] = [await mk('a', 'published'), await mk('b', 'published'), await mk('c', 'draft')];
  });
  test('requires login', async () => {
    expect((await agent().get('/api/v1/favorites')).status).toBe(401);
    expect((await put(agent(), `/api/v1/favorites/${ex1}`)).status).toBe(401);
  });
  test('add is idempotent, list is per user and newest first, remove works', async () => {
    const u = await userAgent('visitor'), other = await userAgent('visitor');
    expect((await put(u.a, `/api/v1/favorites/${ex1}`)).status).toBe(200);
    expect((await put(u.a, `/api/v1/favorites/${ex1}`)).status).toBe(200); // second time: no error, no duplicate
    expect((await put(u.a, `/api/v1/favorites/${ex2}`)).status).toBe(200);
    const ids = await u.a.get('/api/v1/favorites/ids');
    expect(ids.body.ids.sort()).toEqual([ex1, ex2].sort());
    const list = await u.a.get('/api/v1/favorites');
    expect(list.body.meta.total).toBe(2);
    expect(list.body.data[0].id).toBe(ex2); // most recently favourited first
    expect((await other.a.get('/api/v1/favorites/ids')).body.ids).toEqual([]); // not shared between users
    expect((await del(u.a, `/api/v1/favorites/${ex1}`)).status).toBe(204);
    expect((await u.a.get('/api/v1/favorites/ids')).body.ids).toEqual([ex2]);
  });
  test('draft or unknown exhibits cannot be favourited', async () => {
    const u = await userAgent('visitor');
    expect((await put(u.a, `/api/v1/favorites/${draft}`)).status).toBe(404);
    expect((await put(u.a, '/api/v1/favorites/99999999')).status).toBe(404);
    expect((await put(u.a, '/api/v1/favorites/abc')).status).toBe(400);
  });
  test('deleting an exhibit removes it from everyone\'s favourites (cascade)', async () => {
    const u = await userAgent('visitor');
    await put(u.a, `/api/v1/favorites/${ex1}`);
    expect((await del(staff.a, `/api/v1/exhibits/${ex1}`)).status).toBe(204);
    expect((await u.a.get('/api/v1/favorites/ids')).body.ids).not.toContain(ex1);
  });
});

describe('input sanitisation (XSS defence in depth)', () => {
  test('HTML tags are stripped from JSON strings before they reach the database', async () => {
    const email = `c_${uniq()}@example.test`;
    const r = await post(agent(), '/api/v1/contact', { name: 'Eve <b>Evil</b>', email, subject: 'Hello <img src=x onerror=alert(1)>', message: 'Hello <script>alert(1)</script>there, this is fine.' });
    expect(r.status).toBe(201);
    const { query } = await import('../src/config/db.js');
    const row = (await query('SELECT name, subject, message FROM contact_messages WHERE email = $1', [email])).rows[0];
    expect(row.name).toBe('Eve Evil');
    expect(row.subject).toBe('Hello');
    expect(row.message).not.toMatch(/<|script/i);
  });
  test('passwords are never altered by the sanitiser', async () => {
    const email = `test_pw_${uniq()}@example.test`;
    const pw = 'Pa<ss>word-123!';
    expect((await post(agent(), '/api/v1/auth/register', { email, password: pw, full_name: 'PW Test' })).status).toBe(201);
    expect((await post(agent(), '/api/v1/auth/login', { email, password: pw })).status).toBe(200);
  });
});
