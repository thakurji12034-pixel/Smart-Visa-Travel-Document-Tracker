import { Router } from 'express';
import {
  getAdminAnalytics,
  getAuditLogs,
  listTicketsAdmin,
  listUsers,
  toggleUserStatus,
  updateTicketAdmin,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(protect, requireRole('admin'));
router.get('/analytics', getAdminAnalytics);
router.get('/users', listUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.get('/tickets', listTicketsAdmin);
router.patch('/tickets/:id', updateTicketAdmin);
router.get('/logs', getAuditLogs);

export default router;
