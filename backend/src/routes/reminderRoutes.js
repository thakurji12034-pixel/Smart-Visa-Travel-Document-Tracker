import { Router } from 'express';
import {
  getNotifications,
  getReminderSettings,
  markNotificationsRead,
  sendTestReminderEmail,
  updateReminderSettings,
} from '../controllers/reminderController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { reminderPrefSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('traveller'));
router.get('/', getReminderSettings);
router.put('/preferences', validateBody(reminderPrefSchema), updateReminderSettings);
router.post('/test-email', sendTestReminderEmail);
router.get('/notifications', getNotifications);
router.patch('/notifications/read', markNotificationsRead);

export default router;
