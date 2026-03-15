import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Prisma client
vi.mock('../src/lib/prisma.js', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { usageMiddleware } from '../src/middleware/usage.js';
import prisma from '../src/lib/prisma.js';

function mockReqResNext(userId = 'user-1') {
  const req = { userId } as any;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as any;
  const next = vi.fn();
  return { req, res, next };
}

// A date far in the future so the middleware does NOT trigger a reset
const futureResetDate = new Date('2099-01-01T00:00:00Z');

describe('usageMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows request when usage is under free tier limit', async () => {
    const { req, res, next } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      tier: 'free',
      currentMonthUsage: 10,
      usageResetDate: futureResetDate,
    });

    await usageMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalledWith(429);
  });

  it('returns 429 when free tier usage at limit', async () => {
    const { req, res, next } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      tier: 'free',
      currentMonthUsage: 50,
      usageResetDate: futureResetDate,
    });

    await usageMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Usage limit reached',
      limit: 50,
      used: 50,
      tier: 'free',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('allows pro tier up to 500 calls', async () => {
    const { req, res, next } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      tier: 'pro',
      currentMonthUsage: 499,
      usageResetDate: futureResetDate,
    });

    await usageMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalledWith(429);
  });

  it('resets usage on first request of new month', async () => {
    const { req, res, next } = mockReqResNext();
    const pastDate = new Date('2024-01-01');
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      tier: 'free',
      currentMonthUsage: 45,
      usageResetDate: pastDate,
    });
    (prisma.user.update as any).mockResolvedValue({
      id: 'user-1',
      tier: 'free',
      currentMonthUsage: 0,
      usageResetDate: new Date('2099-02-01'),
    });

    await usageMiddleware(req, res, next);

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({ currentMonthUsage: 0 }),
      }),
    );
  });
});
