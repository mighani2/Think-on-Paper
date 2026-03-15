import { Router, Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { authMiddleware } from '../middleware/auth.js';
import prisma from '../lib/prisma.js';
import stripe from '../lib/stripe.js';
import { FREE_LIMIT, PRO_LIMIT } from '../lib/constants.js';

const router = Router();

/**
 * GET /api/billing/usage
 * Returns current usage stats for the authenticated user.
 * Also performs lazy usage reset to keep counters fresh for display.
 */
router.get('/usage', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    let user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        tier: true,
        currentMonthUsage: true,
        usageResetDate: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Lazy usage reset
    const now = new Date();
    if (!user.usageResetDate || now >= user.usageResetDate) {
      const nextReset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      user = await prisma.user.update({
        where: { id: req.userId },
        data: {
          currentMonthUsage: 0,
          usageResetDate: nextReset,
        },
        select: {
          tier: true,
          currentMonthUsage: true,
          usageResetDate: true,
        },
      });
    }

    const limit = user.tier === 'pro' ? PRO_LIMIT : FREE_LIMIT;

    res.json({
      used: user.currentMonthUsage,
      limit,
      tier: user.tier,
    });
  } catch (error) {
    console.error('Usage fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch usage' });
  }
});

/**
 * POST /api/billing/checkout
 * Creates a Stripe Checkout Session for Pro subscription.
 */
router.post('/checkout', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { email: true, stripeCustomerId: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const sessionParams: Record<string, unknown> = {
      mode: 'subscription' as const,
      line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
      success_url: `${process.env.APP_URL}?checkout=success`,
      cancel_url: `${process.env.APP_URL}?checkout=cancel`,
      metadata: { userId: req.userId! },
      subscription_data: {
        metadata: { userId: req.userId! },
      },
    };

    if (user.stripeCustomerId) {
      sessionParams.customer = user.stripeCustomerId;
    } else {
      sessionParams.customer_email = user.email;
    }

    const session = await stripe.checkout.sessions.create(
      sessionParams as Parameters<typeof stripe.checkout.sessions.create>[0]
    );

    res.json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

/**
 * POST /api/billing/portal
 * Creates a Stripe Customer Portal session for subscription management.
 */
router.post('/portal', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { stripeCustomerId: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (!user.stripeCustomerId) {
      res.status(400).json({ error: 'No billing account found. Please subscribe first.' });
      return;
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: process.env.APP_URL!,
    });

    res.json({ url: portalSession.url });
  } catch (error) {
    console.error('Portal error:', error);
    res.status(500).json({ error: 'Failed to create portal session' });
  }
});

/**
 * Webhook handler -- exported separately for raw body mounting in index.ts.
 * Verifies Stripe signature and handles 3 event types.
 */
export async function webhookHandler(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'];

  if (!sig) {
    res.status(400).json({ error: 'Missing stripe-signature header' });
    return;
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Webhook signature verification failed:', message);
    res.status(400).json({ error: `Webhook Error: ${message}` });
    return;
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.metadata?.userId;
        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: {
              tier: 'pro',
              subscriptionStatus: 'active',
              stripeCustomerId: session.customer as string,
            },
          });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const customerId = subscription.customer as string;
        await prisma.user.update({
          where: { stripeCustomerId: customerId },
          data: {
            tier: 'free',
            subscriptionStatus: 'cancelled',
          },
        });
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const customerId = invoice.customer as string;
        await prisma.user.update({
          where: { stripeCustomerId: customerId },
          data: {
            tier: 'free',
            subscriptionStatus: 'past_due',
          },
        });
        break;
      }
    }
  } catch (error) {
    console.error('Webhook processing error:', error);
    // Still return 200 to prevent Stripe from retrying
  }

  res.json({ received: true });
}

export default router;
