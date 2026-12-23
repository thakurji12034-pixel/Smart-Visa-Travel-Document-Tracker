import SupportTicket from '../models/SupportTicket.js';
import { recordAudit } from '../utils/auditHelper.js';

export async function createTicket(req, res, next) {
  try {
    const ticket = await SupportTicket.create({
      user: req.user._id,
      subject: req.body.subject,
      category: req.body.category || 'Other',
      message: req.body.message,
    });
    await recordAudit({ actor: req.user, action: 'TICKET_CREATED', targetType: 'SupportTicket', targetId: ticket._id });
    return res.status(201).json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
}

export async function getMyTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, tickets });
  } catch (err) {
    next(err);
  }
}
