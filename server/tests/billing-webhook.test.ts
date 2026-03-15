import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Prisma client
vi.mock('../src/lib/prisma.js', () => ({
  default: {
    user: {
      update: vi.fn(),
    },
  },
}));

// Mock Stripe SDK - use vi.hoisted to avoid hoisting issues
const { mockConstructEvent } = vi.hoisted(() => ({
  mockConstructEvent: vi.fn(),
}));

vi.mock('stripe', () => {
  return {
    default: class MockStripe {
      checkout = { sessions: { create: vi.fn() } };
      billingPortal = { sessions: { create: vi.fn() } };
      webhooks = { constructEvent: mockConstructEvent };
    },
  };
});

import { webhookHandler } from '../src/routes/billing.js';
import prisma from '../src/lib/prisma.js';

function mockReqRes(body = '', sig = 'valid-sig') {
  const req = {
    body,
    headers: { 'stripe-signature': sig },
  } as any;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
  } as any;
  return { req, res };
}

describe('webhook handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('upgrades user on checkout.session.completed', async () => {
    const { req, res } = mockReqRes();
    mockConstructEvent.mockReturnValue({
      type: 'checkout.session.completed',
      data: {
        object: {
          metadata: { userId: 'user-1' },
          customer: 'cus_123',
          subscription: 'sub_123',
        },
      },
    });

    await webhookHandler(req, res);

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({ tier: 'pro' }),
      }),
    );
  });

  it('downgrades user on customer.subscription.deleted', async () => {
    const { req, res } = mockReqRes();
    mockConstructEvent.mockReturnValue({
      type: 'customer.subscription.deleted',
      data: {
        object: {
          customer: 'cus_123',
        },
      },
    });

    await webhookHandler(req, res);

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stripeCustomerId: 'cus_123' },
        data: expect.objectContaining({
          tier: 'free',
          subscriptionStatus: 'cancelled',
        }),
      }),
    );
  });

  it('downgrades immediately on invoice.payment_failed', async () => {
    const { req, res } = mockReqRes();
    mockConstructEvent.mockReturnValue({
      type: 'invoice.payment_failed',
      data: {
        object: {
          customer: 'cus_123',
        },
      },
    });

    await webhookHandler(req, res);

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stripeCustomerId: 'cus_123' },
        data: expect.objectContaining({
          tier: 'free',
          subscriptionStatus: 'past_due',
        }),
      }),
    );
  });

  it('verifies Stripe webhook signature', async () => {
    const { req, res } = mockReqRes('bad-body', 'bad-sig');
    mockConstructEvent.mockImplementation(() => {
      throw new Error('Webhook signature verification failed');
    });

    await webhookHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});
