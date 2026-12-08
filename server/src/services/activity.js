import { query } from '../config/db.js';

export async function logActivity(req, action, entityType = null, entityId = null, metadata = {}) {
  try {
    await query(
      `INSERT INTO user_activity (user_id, action, entity_type, entity_id, metadata, ip_address)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [req?.user?.id ?? null, action, entityType, entityId == null ? null : String(entityId), metadata, req?.ip ?? null]);
  } catch (e) { console.error('activity log failed', e.message); }
}
