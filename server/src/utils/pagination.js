import { z } from 'zod';

export const pageSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
};
export const offsetOf = (page, limit) => (page - 1) * limit;
export const meta = (page, limit, total) => ({ page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });

// Escape LIKE wildcards in user input
export const likeEscape = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);
export const like = (s) => `%${likeEscape(s)}%`;
