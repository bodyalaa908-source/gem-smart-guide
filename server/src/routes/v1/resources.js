import { z } from 'zod';
import { makeCrud } from './crud.js';

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, numbers and dashes').max(80);
const t = (n) => z.string().trim().min(1).max(n);
const opt = (n) => z.string().trim().max(n).nullish().transform((v) => (v === '' ? null : v));
const id = z.coerce.number().int().positive();
const idArg = (col) => ({ type: z.coerce.number().int().positive(), sql: (i) => `${col} = $${i}` });
const bool = z.boolean();

export const categories = makeCrud({
  table: 'categories', entity: 'category',
  create: z.object({ type: z.enum(['exhibit', 'faq', 'facility']), slug, name_en: t(100), name_ar: t(100), sort_order: z.number().int().default(0) }),
  searchCols: ['name_en', 'name_ar'],
  filters: { type: { type: z.enum(['exhibit', 'faq', 'facility']), sql: (i) => `type = $${i}` } },
  sorts: { order: 'sort_order, id', name: 'name_en' }, defaultSort: 'order',
});

export const faqs = makeCrud({
  table: 'faqs', entity: 'faq', publicWhere: 'is_published',
  create: z.object({ category_id: id, question_en: t(400), question_ar: t(400), answer_en: t(4000), answer_ar: t(4000),
    sort_order: z.number().int().default(0), needs_verification: bool.default(false), is_published: bool.default(true) }),
  searchCols: ['question_en', 'question_ar', 'answer_en', 'answer_ar'],
  filters: {
    category_id: idArg('category_id'),
    category: { type: z.string().max(80), sql: (i) => `category_id IN (SELECT id FROM categories WHERE type='faq' AND slug = $${i})` },
  },
  sorts: { order: 'sort_order, id', newest: 'created_at DESC' }, defaultSort: 'order',
});

export const facilities = makeCrud({
  table: 'facilities', entity: 'facility', publicWhere: 'is_active',
  create: z.object({ slug, category_id: id.nullish(), location_id: id.nullish(), name_en: t(150), name_ar: t(150),
    description_en: opt(3000), description_ar: opt(3000), needs_verification: bool.default(true), is_active: bool.default(true) }),
  searchCols: ['name_en', 'name_ar', 'description_en', 'description_ar'],
  filters: {
    category_id: idArg('category_id'),
    category: { type: z.string().max(80), sql: (i) => `category_id IN (SELECT id FROM categories WHERE type='facility' AND slug = $${i})` },
  },
  sorts: { name: 'name_en', newest: 'created_at DESC' }, defaultSort: 'name',
});

export const locations = makeCrud({
  table: 'museum_locations', entity: 'location', publicWhere: 'is_active',
  create: z.object({ slug, name_en: t(150), name_ar: t(150), description_en: opt(3000), description_ar: opt(3000),
    location_type: z.enum(['gallery', 'facility', 'entrance', 'outdoor', 'other']).default('gallery'), floor_label: opt(40),
    map_x: z.number().min(0).max(100).nullish(), map_y: z.number().min(0).max(100).nullish(),
    needs_verification: bool.default(true), is_active: bool.default(true) }),
  searchCols: ['name_en', 'name_ar'],
  filters: { location_type: { type: z.enum(['gallery', 'facility', 'entrance', 'outdoor', 'other']), sql: (i) => `location_type = $${i}` } },
  sorts: { name: 'name_en', newest: 'created_at DESC' }, defaultSort: 'name',
});

export const visitorInfo = makeCrud({
  table: 'visitor_information', entity: 'visitor_info',
  create: z.object({ info_key: z.string().trim().regex(/^[a-z0-9_]+$/).max(60), title_en: t(150), title_ar: t(150),
    content_en: opt(8000), content_ar: opt(8000), needs_verification: bool.default(true), sort_order: z.number().int().default(0) }),
  searchCols: ['title_en', 'title_ar', 'content_en', 'content_ar'],
  filters: { info_key: { type: z.string().max(60), sql: (i) => `info_key = $${i}` } },
  sorts: { order: 'sort_order, id' }, defaultSort: 'order',
  // Marking an entry as verified stamps who/when.
  transform: (data, req) => (data.needs_verification === false
    ? { ...data, last_verified_at: new Date().toISOString(), updated_by: req.user.id } : { ...data, updated_by: req.user.id }),
});
