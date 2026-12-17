import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { getNotifications, markAsRead, clearAll } from '../controllers/notifications';

const router = Router();

router.use(requireAuth);

router.get('/', getNotifications);
router.put('/:id/read', markAsRead);
router.delete('/clear', clearAll);

export default router;
