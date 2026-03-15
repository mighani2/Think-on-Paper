import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.js';
import prisma from '../lib/prisma.js';
import { FREE_LIMIT, PRO_LIMIT } from '../lib/constants.js';

/**
 * Usage metering middleware.
 * Checks if user has remaining quota for the current billing month.
 * Performs lazy usage reset on first request of a new calendar month.
 * Does NOT increment usage -- only checks. Increment happens after successful AI calls.
 */
export async function usageMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        tier: true,
        currentMonthUsage: true,
        usageResetDate: true,
      },
    });

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    // Lazy usage reset: if usageResetDate is null or in the past, reset counter
    const now = new Date();
    if (!user.usageResetDate || now >= user.usageResetDate) {
      const nextReset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          currentMonthUsage: 0,
          usageResetDate: nextReset,
        },
        select: {
          id: true,
          tier: true,
          currentMonthUsage: true,
          usageResetDate: true,
        },
      });
    }

    const limit = user.tier === 'pro' ? PRO_LIMIT : FREE_LIMIT;

    if (user.currentMonthUsage >= limit) {
      res.status(429).json({
        error: 'Usage limit reached',
        limit,
        used: user.currentMonthUsage,
        tier: user.tier,
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Usage middleware error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
