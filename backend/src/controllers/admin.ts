import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// System stats & overview
export const getAdminStats = async (req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalAccounts,
      activeAccounts,
      totalEmails,
      totalSummaries,
      recentUsers,
      recentSummaries
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'active' } }),
      prisma.user.count({ where: { status: 'suspended' } }),
      prisma.gmailAccount.count(),
      prisma.gmailAccount.count({ where: { status: 'active' } }),
      prisma.email.count(),
      prisma.emailSummary.count(),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          role: true,
          status: true,
          createdAt: true
        }
      }),
      prisma.emailSummary.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          email: {
            select: {
              subject: true,
              sender: true,
              receivedAt: true,
              gmailAccount: {
                select: {
                  email: true,
                  user: {
                    select: {
                      name: true,
                      email: true
                    }
                  }
                }
              }
            }
          }
        }
      })
    ]);

    const memoryUsage = process.memoryUsage();

    res.json({
      metrics: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalAccounts,
        activeAccounts,
        totalEmails,
        totalSummaries,
        aiCoveragePercent: totalEmails > 0 ? Math.round((totalSummaries / totalEmails) * 100) : 0
      },
      recentUsers,
      recentSummaries,
      systemInfo: {
        version: '1.2.0 (Commercial Edition)',
        environment: process.env.NODE_ENV || 'production',
        uptimeSeconds: Math.floor(process.uptime()),
        memoryRssMb: Math.round(memoryUsage.rss / 1024 / 1024),
        nodeVersion: process.version,
        database: 'SQLite (Healthy)'
      }
    });
  } catch (err) {
    console.error('Admin Stats Error:', err);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
};

// All users list with details
export const getAdminUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        gmailAccounts: {
          select: {
            id: true,
            email: true,
            displayName: true,
            status: true,
            lastSyncAt: true,
            _count: {
              select: { emails: true }
            }
          }
        },
        _count: {
          select: {
            gmailAccounts: true,
            notifications: true
          }
        }
      }
    });

    // Compute total emails and summaries per user
    const usersWithStats = await Promise.all(
      users.map(async (u) => {
        const totalUserEmails = u.gmailAccounts.reduce((acc, a) => acc + a._count.emails, 0);
        
        const totalUserSummaries = await prisma.emailSummary.count({
          where: {
            email: {
              gmailAccount: {
                userId: u.id
              }
            }
          }
        });

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          avatar: u.avatar,
          role: u.role,
          status: u.status,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
          connectedAccountsCount: u._count.gmailAccounts,
          totalEmailsCount: totalUserEmails,
          totalSummariesCount: totalUserSummaries,
          accounts: u.gmailAccounts
        };
      })
    );

    res.json(usersWithStats);
  } catch (err) {
    console.error('Admin Users Error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// Change user role (admin / user)
export const updateUserRole = async (req: Request, res: Response) => {
  const adminId = (req as any).userId;
  const { id } = req.params;
  const { role } = req.body;

  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role. Must be admin or user.' });
  }

  try {
    // If admin is demoting themselves, ensure another admin exists
    if (adminId === id && role === 'user') {
      const otherAdmins = await prisma.user.count({
        where: {
          role: 'admin',
          id: { not: adminId }
        }
      });
      if (otherAdmins === 0) {
        return res.status(400).json({ error: 'Cannot demote the last remaining administrator.' });
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role }
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    console.error('Update Role Error:', err);
    res.status(500).json({ error: 'Failed to update user role' });
  }
};

// Change user status (active / suspended)
export const updateUserStatus = async (req: Request, res: Response) => {
  const adminId = (req as any).userId;
  const { id } = req.params;
  const { status } = req.body;

  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be active or suspended.' });
  }

  if (adminId === id) {
    return res.status(400).json({ error: 'You cannot suspend your own account.' });
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: { status }
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    console.error('Update Status Error:', err);
    res.status(500).json({ error: 'Failed to update user status' });
  }
};

// Delete user permanently
export const deleteUser = async (req: Request, res: Response) => {
  const adminId = (req as any).userId;
  const { id } = req.params;

  if (adminId === id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }

  try {
    await prisma.user.delete({
      where: { id }
    });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete User Error:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

// All accounts across platform
export const getAdminAccounts = async (req: Request, res: Response) => {
  try {
    const accounts = await prisma.gmailAccount.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true
          }
        },
        _count: {
          select: { emails: true }
        }
      }
    });

    res.json(accounts);
  } catch (err) {
    console.error('Admin Accounts Error:', err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
};
