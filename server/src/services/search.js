import { query } from '../config/db.js';
import { like, likeEscape } from '../utils/pagination.js';
import { normalizeQuery } from '../utils/text.js';

export const SEARCH_CATEGORIES = ['exhibits', 'faqs', 'facilities', 'info', 'locations'];
const L = (lang) => (lang === 'ar' ? 'ar' : 'en');

const snippet = (s) => (s ? String(s).replace(/\s+/g, ' ').slice(0, 160) : '');

export async function searchAll({ q, lang = 'en', category, limit = 8 }) {
  const l = L(lang);
  const p = [like(q), q];
  const per = category ? Math.max(limit, 20) : limit;
  const want = (c) => !category || category === c;
  const jobs = [];

  if (want('exhibits')) jobs.push(query(
    `SELECT id, slug, name_${l} AS title, description_${l} AS body, 'exhibit' AS type,
            GREATEST(similarity(name_en,$2), similarity(name_ar,$2)) AS score
     FROM exhibits
     WHERE status='published' AND (name_en ILIKE $1 OR name_ar ILIKE $1 OR description_en ILIKE $1 OR description_ar ILIKE $1
           OR period_en ILIKE $1 OR period_ar ILIKE $1 OR similarity(name_en,$2) > 0.3 OR similarity(name_ar,$2) > 0.3)
     ORDER BY score DESC, view_count DESC LIMIT ${per}`, p)
    .then((r) => r.rows.map((x) => ({ type: 'exhibit', id: x.id, title: x.title, snippet: snippet(x.body), url: `/exhibits/${x.slug}` }))));

  if (want('faqs')) jobs.push(query(
    `SELECT id, question_${l} AS title, answer_${l} AS body
     FROM faqs WHERE is_published AND (question_en ILIKE $1 OR question_ar ILIKE $1 OR answer_en ILIKE $1 OR answer_ar ILIKE $1
           OR similarity(question_en,$2) > 0.3 OR similarity(question_ar,$2) > 0.3)
     ORDER BY GREATEST(similarity(question_en,$2), similarity(question_ar,$2)) DESC LIMIT ${per}`, p)
    .then((r) => r.rows.map((x) => ({ type: 'faq', id: x.id, title: x.title, snippet: snippet(x.body), url: `/faq?open=${x.id}` }))));

  if (want('facilities')) jobs.push(query(
    `SELECT id, slug, name_${l} AS title, description_${l} AS body FROM facilities
     WHERE is_active AND (name_en ILIKE $1 OR name_ar ILIKE $1 OR description_en ILIKE $1 OR description_ar ILIKE $1) LIMIT ${per}`, [p[0]])
    .then((r) => r.rows.map((x) => ({ type: 'facility', id: x.id, title: x.title, snippet: snippet(x.body), url: `/services#${x.slug}` }))));

  if (want('info')) jobs.push(query(
    `SELECT id, info_key, title_${l} AS title, content_${l} AS body FROM visitor_information
     WHERE title_en ILIKE $1 OR title_ar ILIKE $1 OR content_en ILIKE $1 OR content_ar ILIKE $1 ORDER BY sort_order LIMIT ${per}`, [p[0]])
    .then((r) => r.rows.map((x) => ({ type: 'info', id: x.id, title: x.title, snippet: snippet(x.body), url: `/services#${x.info_key}` }))));

  if (want('locations')) jobs.push(query(
    `SELECT id, slug, name_${l} AS title, description_${l} AS body FROM museum_locations
     WHERE is_active AND (name_en ILIKE $1 OR name_ar ILIKE $1) LIMIT ${per}`, [p[0]])
    .then((r) => r.rows.map((x) => ({ type: 'location', id: x.id, title: x.title, snippet: snippet(x.body), url: `/guide?location=${x.slug}` }))));

  return (await Promise.all(jobs)).flat();
}

export async function logSearch({ userId, q, lang, category, resultCount }) {
  await query(
    `INSERT INTO search_logs (user_id, query, normalized_query, lang, category, result_count) VALUES ($1,$2,$3,$4,$5,$6)`,
    [userId ?? null, q.slice(0, 200), normalizeQuery(q).slice(0, 200), lang ?? null, category ?? null, resultCount]);
}

export async function suggest(q, lang = 'en') {
  const l = L(lang);
  const prefix = `${likeEscape(q)}%`;
  const word = `% ${likeEscape(q)}%`;
  const [ex, pop] = await Promise.all([
    query(`SELECT name_${l} AS text FROM exhibits WHERE status='published' AND (name_${l} ILIKE $1 OR name_${l} ILIKE $2)
           ORDER BY view_count DESC LIMIT 5`, [prefix, word]),
    query(`SELECT normalized_query AS text, count(*) c FROM search_logs
           WHERE result_count > 0 AND normalized_query LIKE $1 GROUP BY 1 ORDER BY c DESC LIMIT 3`, [prefix]),
  ]);
  const seen = new Set();
  return [...ex.rows.map((r) => ({ text: r.text, kind: 'exhibit' })), ...pop.rows.map((r) => ({ text: r.text, kind: 'popular' }))]
    .filter((s) => !seen.has(s.text.toLowerCase()) && seen.add(s.text.toLowerCase())).slice(0, 7);
}

export async function popularSearches(limit = 8) {
  const { rows } = await query(
    `SELECT normalized_query AS query, count(*)::int AS count FROM search_logs
     WHERE result_count > 0 AND created_at > now() - interval '30 days'
     GROUP BY 1 ORDER BY count DESC, 1 LIMIT $1`, [limit]);
  return rows;
}
