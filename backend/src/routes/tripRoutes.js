import { Router } from 'express';
import { createTrip, deleteTrip, listTripsAndStats } from '../controllers/tripController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { tripSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('traveller'));
router.get('/', listTripsAndStats);
router.post('/', validateBody(tripSchema), createTrip);
router.delete('/:id', deleteTrip);

export default router;
