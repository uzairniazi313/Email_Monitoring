import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middlewares/auth';
import {
  getAdminStats,
  getAdminUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  getAdminAccounts
} from '../controllers/admin';

const router = Router();

// Protect all admin routes with authentication and admin privilege check
router.use(requireAuth, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/users', getAdminUsers);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/accounts', getAdminAccounts);

export default router;
