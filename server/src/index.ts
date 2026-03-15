import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import sessionRoutes from './routes/sessions.js';
import aiRoutes from './routes/ai.js';
import billingRoutes, { webhookHandler } from './routes/billing.js';
import telemetryRoutes from './routes/telemetry.js';
import { authMiddleware } from './middleware/auth.js';
import { usageMiddleware } from './middleware/usage.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());

// CRITICAL: Webhook route FIRST with raw body (before express.json)
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), webhookHandler);

// JSON parser AFTER webhook route
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/ai', authMiddleware, usageMiddleware, aiRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/telemetry', authMiddleware, telemetryRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
