import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { validate } from '../../middleware/validate.js';
import { contactLimiter } from '../../middleware/rateLimit.js';
import { h } from '../../utils/h.js';

const router = Router();

router.post('/', contactLimiter, validate({ body: z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(0).optional(), // honeypot: real users never fill this hidden field
}) }), h(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await query('INSERT INTO contact_messages (name, email, subject, message) VALUES ($1,$2,$3,$4)', [name, email, subject, message]);
  res.status(201).json({ ok: true });
}));

export default router;
