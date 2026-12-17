import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { summarizeEmail, getSummaries, clearSummaries } from '../controllers/summaries';

const router = Router();

router.use(requireAuth);

router.post('/generate', summarizeEmail);
router.get('/', getSummaries);
router.delete('/clear', clearSummaries);

export default router;
