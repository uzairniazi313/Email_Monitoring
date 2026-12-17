import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { getOverviewStats } from '../controllers/dashboard';

const router = Router();

router.use(requireAuth);

router.get('/overview', getOverviewStats);

export default router;
