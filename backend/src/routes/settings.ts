import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { getSettings, updateSettings } from '../controllers/settings';

const router = Router();

router.use(requireAuth);

router.get('/', getSettings);
router.put('/', updateSettings);

export default router;
