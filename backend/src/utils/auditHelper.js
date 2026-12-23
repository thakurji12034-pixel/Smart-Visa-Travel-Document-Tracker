import AuditLog from '../models/AuditLog.js';

export async function recordAudit({ actor = null, action, targetType = '', targetId = '', details = '' }) {
  try {
    await AuditLog.create({
      actor: actor?._id || null,
      actorEmail: actor?.email || 'system',
      actorRole: actor?.role || 'system',
      action,
      targetType,
      targetId: String(targetId || ''),
      details,
    });
  } catch {
    // Non-blocking audit telemetry
  }
}
