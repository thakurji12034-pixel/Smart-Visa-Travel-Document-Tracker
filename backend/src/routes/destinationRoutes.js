import { Router } from 'express';
import {
  downloadDestinationChecklistPdf,
  getDestinationByCode,
  listDestinations,
} from '../controllers/destinationController.js';

const router = Router();

router.get('/', listDestinations);
router.get('/:code', getDestinationByCode);
router.get('/:code/checklist.pdf', downloadDestinationChecklistPdf);

export default router;
