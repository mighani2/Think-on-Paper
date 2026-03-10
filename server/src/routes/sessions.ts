import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// List all sessions for the authenticated user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.userId },
      select: {
        id: true,
        title: true,
        theme: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ sessions });
  } catch (err) {
    console.error('List sessions error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new session
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title } = req.body;
    const session = await prisma.session.create({
      data: {
        title: title || 'Untitled Session',
        userId: req.userId!,
      },
    });
    res.status(201).json({ session });
  } catch (err) {
    console.error('Create session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a single session
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const session = await prisma.session.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json({ session });
  } catch (err) {
    console.error('Get session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a session (used for autosave)
router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.session.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const { title, nodes, edges, theme, viewport, edgeCounter, showOrder } = req.body;
    const session = await prisma.session.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title }),
        ...(nodes !== undefined && { nodes }),
        ...(edges !== undefined && { edges }),
        ...(theme !== undefined && { theme }),
        ...(viewport !== undefined && { viewport }),
        ...(edgeCounter !== undefined && { edgeCounter }),
        ...(showOrder !== undefined && { showOrder }),
      },
    });
    res.json({ session });
  } catch (err) {
    console.error('Update session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a session
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.session.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    await prisma.session.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
