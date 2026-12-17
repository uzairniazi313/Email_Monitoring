import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { startGmailConnect, gmailConnectCallback, getAccounts, disconnectAccount } from '../controllers/accounts';

const router = Router();

// OAuth callback from Google doesn't easily send Auth headers since it's a browser redirect,
// but our controller handles it via state param or we can check session cookie if we had one.
router.get('/google/callback', gmailConnectCallback);

// Protected routes
router.use(requireAuth);

router.get('/google/start', startGmailConnect);
router.get('/', getAccounts);
router.delete('/:id', disconnectAccount);

export default router;
