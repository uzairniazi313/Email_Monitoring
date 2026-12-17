import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { syncEmails, getEmails, getEmailById, updateEmailImportant, updateSenderImportant, updateEmailRead } from '../controllers/emails';

const router = Router();

router.use(requireAuth);

router.post('/sync', syncEmails);
router.get('/', getEmails);
router.get('/:id', getEmailById);
router.put('/senders/important', updateSenderImportant);
router.put('/:id/important', updateEmailImportant);
router.put('/:id/read', updateEmailRead);

export default router;
