import { Router } from 'express';
import { createTicket, getMyTickets } from '../controllers/ticketController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ticketSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('traveller'));
router.get('/mine', getMyTickets);
router.post('/', validateBody(ticketSchema), createTicket);

export default router;
