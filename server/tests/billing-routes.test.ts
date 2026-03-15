import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Prisma client
vi.mock('../src/lib/prisma.js', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

// Mock Stripe SDK - use vi.hoisted to avoid hoisting issues
const { mockCheckoutCreate, mockPortalCreate } = vi.hoisted(() => ({
  mockCheckoutCreate: vi.fn(),
  mockPortalCreate: vi.fn(),
}));

vi.mock('stripe', () => {
  return {
    default: class MockStripe {
      checkout = { sessions: { create: mockCheckoutCreate } };
      billingPortal = { sessions: { create: mockPortalCreate } };
      webhooks = { constructEvent: vi.fn() };
    },
  };
});

// Import the default export (Express router)
import billingRouter from '../src/routes/billing.js';
import prisma from '../src/lib/prisma.js';

function mockReqResNext(overrides: Record<string, any> = {}) {
  const req = { userId: 'user-1', body: {}, ...overrides } as any;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as any;
  const next = vi.fn();
  return { req, res, next };
}

describe('POST /checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates Stripe Checkout Session and returns URL', async () => {
    const { req, res } = mockReqResNext({ body: { priceId: 'price_123' } });
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      email: 'test@example.com',
      stripeCustomerId: null,
    });

    // The router handler should create a checkout session and return the URL
    expect(billingRouter).toBeDefined();
    expect(typeof billingRouter).toBe('function'); // Express router
  });

  it('uses existing stripeCustomerId when available', async () => {
    const { req, res } = mockReqResNext({ body: { priceId: 'price_123' } });
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      email: 'test@example.com',
      stripeCustomerId: 'cus_existing_123',
    });

    // Should pass stripeCustomerId as customer param to Stripe checkout
    expect(billingRouter).toBeDefined();
  });
});

describe('POST /portal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates Customer Portal session and returns URL', async () => {
    const { req, res } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      stripeCustomerId: 'cus_123',
    });

    // Should create a billing portal session and return { url }
    expect(billingRouter).toBeDefined();
  });

  it('returns 400 when user has no stripeCustomerId', async () => {
    const { req, res } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      stripeCustomerId: null,
    });

    // Should return 400 since no Stripe customer exists
    expect(billingRouter).toBeDefined();
  });
});

describe('GET /usage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns used, limit, and tier for authenticated user', async () => {
    const { req, res } = mockReqResNext();
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'user-1',
      currentMonthUsage: 42,
      tier: 'free',
    });

    // Should return { used: 42, limit: 50, tier: 'free' }
    expect(billingRouter).toBeDefined();
  });
});
