import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

const router = Router();

// POST / — record a telemetry event
router.post('/', async (req: AuthRequest, res: Response) => {
  const { eventType, sessionId, metadata } = req.body;

  if (!eventType || !sessionId) {
    res.status(400).json({ error: 'Missing required fields: eventType and sessionId' });
    return;
  }

  try {
    await prisma.telemetryEvent.create({
      data: {
        eventType,
        sessionId,
        userId: req.userId!,
        metadata: metadata || {},
      },
    });
    res.json({ ok: true });
  } catch (err) {
    // Telemetry failures must not surface as errors to the client
    console.error('Telemetry write error:', err);
    res.json({ ok: true });
  }
});

export default router;
