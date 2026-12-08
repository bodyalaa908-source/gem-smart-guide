import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { SEARCH_CATEGORIES, searchAll, logSearch, suggest, popularSearches } from '../../services/search.js';

const router = Router();
const lang = z.enum(['en', 'ar']).default('en');

router.get('/', validate({ query: z.object({
  q: z.string().trim().min(1, 'Enter a search term').max(100),
  lang, category: z.enum(SEARCH_CATEGORIES).optional(),
}) }), h(async (req, res) => {
  const { q, category } = req.query;
  const results = await searchAll({ q, lang: req.query.lang, category });
  await logSearch({ userId: req.user?.id, q, lang: req.query.lang, category, resultCount: results.length });
  res.json({ query: q, total: results.length, results });
}));

router.get('/suggest', validate({ query: z.object({ q: z.string().trim().min(1).max(60), lang }) }),
  h(async (req, res) => res.json({ suggestions: await suggest(req.query.q, req.query.lang) })));

router.get('/popular', h(async (req, res) => res.json({ popular: await popularSearches() })));

router.get('/history', requireAuth, h(async (req, res) => {
  const { rows } = await query(
    `SELECT query, max(created_at) AS last_at FROM search_logs WHERE user_id=$1 GROUP BY query ORDER BY last_at DESC LIMIT 10`, [req.user.id]);
  res.json({ history: rows });
}));

router.delete('/history', requireAuth, h(async (req, res) => {
  await query('DELETE FROM search_logs WHERE user_id=$1', [req.user.id]);
  res.status(204).end();
}));

export default router;
