import { Router, Response } from 'express';
import { createParser, type EventSourceMessage } from 'eventsource-parser';
import prisma from '../lib/prisma.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { streamChatCompletion, DEFAULT_MODEL } from '../lib/openrouter.js';
import { serializeGraphToString } from '../lib/graphSerializer.js';
import { buildSocraticMessages } from '../lib/prompts.js';

const router = Router();

// ── GET /advisors — list public advisors ────────────────────────────────────

router.get('/advisors', authMiddleware, async (_req: AuthRequest, res: Response) => {
  try {
    const advisors = await prisma.advisor.findMany({
      where: { isPublic: true },
    });
    res.json({ advisors });
  } catch (err) {
    console.error('List advisors error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ── POST /ask — streamed Socratic AI response ──────────────────────────────

router.post('/ask', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { graph, advisorId, model: requestModel } = req.body;

  // --- Validation ---
  if (!graph || !advisorId) {
    res.status(400).json({ error: 'Missing required fields: graph and advisorId' });
    return;
  }

  if (!graph.nodes || !graph.edges) {
    res.status(400).json({ error: 'Graph must include nodes and edges arrays' });
    return;
  }

  try {
    // --- Look up advisor ---
    const advisor = await prisma.advisor.findUnique({ where: { id: advisorId } });
    if (!advisor) {
      res.status(404).json({ error: 'Advisor not found' });
      return;
    }

    // --- Determine model (request > advisor default > DEFAULT_MODEL) ---
    const model = requestModel || advisor.model || DEFAULT_MODEL;

    // --- Serialize graph and build prompt ---
    const graphContext = serializeGraphToString(graph.nodes, graph.edges);
    const messages = buildSocraticMessages(advisor.systemPrompt, graphContext);

    // --- SSE headers ---
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // --- Abort on client disconnect ---
    const controller = new AbortController();
    req.on('close', () => controller.abort());

    // --- Stream from OpenRouter ---
    const upstream = await streamChatCompletion({
      model,
      messages,
      signal: controller.signal,
    });

    if (!upstream.body) {
      res.write(`data: ${JSON.stringify({ error: { message: 'No response stream from AI service' } })}\n\n`);
      res.end();
      return;
    }

    // --- Parse SSE and forward to client ---
    const parser = createParser({
      onEvent(event: EventSourceMessage) {
        // Forward each event as-is to the client
        if (event.data === '[DONE]') {
          res.write('data: [DONE]\n\n');
          res.end();
          return;
        }
        res.write(`data: ${event.data}\n\n`);
      },
    });

    // Read the upstream body as a stream
    const reader = (upstream.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch (streamErr: any) {
      // AbortError is expected when client disconnects
      if (streamErr?.name === 'AbortError') {
        return;
      }
      // Error mid-stream: send as SSE event since headers are already sent
      console.error('Stream error:', streamErr);
      res.write(`data: ${JSON.stringify({ error: { message: 'AI is temporarily unavailable' } })}\n\n`);
    }

    // Ensure response is ended
    if (!res.writableEnded) {
      res.end();
    }
  } catch (err: any) {
    console.error('AI ask error:', err);
    if (res.headersSent) {
      // Headers already sent — deliver error as SSE event
      res.write(`data: ${JSON.stringify({ error: { message: 'AI is temporarily unavailable' } })}\n\n`);
      res.end();
    } else {
      res.status(502).json({ error: 'AI service is temporarily unavailable' });
    }
  }
});

export default router;
