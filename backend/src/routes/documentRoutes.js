import { Router } from 'express';
import {
  createInsurance,
  createPassport,
  createVaccination,
  createVisa,
  deleteSupportingFile,
  deleteTypedDocument,
  downloadSupportingFile,
  getDashboardSummary,
  listAllDocuments,
  updateInsurance,
  updatePassport,
  updateVaccination,
  updateVisa,
  uploadSupportingFile,
} from '../controllers/documentController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { insuranceSchema, passportSchema, vaccinationSchema, visaSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);

router.get('/dashboard', requireRole('traveller'), getDashboardSummary);
router.get('/', requireRole('traveller'), listAllDocuments);

router.post('/passports', requireRole('traveller'), validateBody(passportSchema), createPassport);
router.put('/passports/:id', requireRole('traveller'), updatePassport);

router.post('/visas', requireRole('traveller'), validateBody(visaSchema), createVisa);
router.put('/visas/:id', requireRole('traveller'), updateVisa);

router.post('/insurances', requireRole('traveller'), validateBody(insuranceSchema), createInsurance);
router.put('/insurances/:id', requireRole('traveller'), updateInsurance);

router.post('/vaccinations', requireRole('traveller'), validateBody(vaccinationSchema), createVaccination);
router.put('/vaccinations/:id', requireRole('traveller'), updateVaccination);

router.delete('/:type/:id', requireRole('traveller'), deleteTypedDocument);

router.post('/files/upload', requireRole('traveller'), uploadMiddleware.single('file'), uploadSupportingFile);
router.get('/files/:id/download', requireRole('traveller', 'admin'), downloadSupportingFile);
router.delete('/files/:id', requireRole('traveller', 'admin'), deleteSupportingFile);

export default router;
