import { Router, Response } from 'express';
import { createParser, type EventSourceMessage } from 'eventsource-parser';
import prisma from '../lib/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { streamChatCompletion, DEFAULT_MODEL } from '../lib/openrouter.js';
import { serializeGraphToString } from '../lib/graphSerializer.js';
import { buildSocraticMessages, buildScanMessages, buildProvocationMessages } from '../lib/prompts.js';
import { computeGraphDistance } from '../lib/graphDistance.js';

const router = Router();

// ── GET /advisors — list public advisors ────────────────────────────────────

router.get('/advisors', async (_req: AuthRequest, res: Response) => {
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

router.post('/ask', async (req: AuthRequest, res: Response) => {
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
    let streamSuccess = false;
    const parser = createParser({
      onEvent(event: EventSourceMessage) {
        // Forward each event as-is to the client
        if (event.data === '[DONE]') {
          streamSuccess = true;
          res.write('data: [DONE]\n\n');
          return;
        }
        res.write(`data: ${event.data}\n\n`);
      },
    });

    // Read the upstream body as a stream
    const reader = (upstream.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();

    try {
      // eslint-disable-next-line no-constant-condition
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

    // Increment usage only on successful stream completion
    if (streamSuccess) {
      await prisma.user.update({
        where: { id: req.userId },
        data: { currentMonthUsage: { increment: 1 } },
      });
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

// ── POST /scan — ghost edge suggestions (non-streaming JSON) ───────────────

router.post('/scan', async (req: AuthRequest, res: Response) => {
  const { graph, advisorId } = req.body;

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

    // --- Determine model ---
    const model = advisor.model || DEFAULT_MODEL;

    // --- Serialize graph and build prompt ---
    const graphContext = serializeGraphToString(graph.nodes, graph.edges);
    const messages = buildScanMessages(graphContext);

    // --- Collect full response (not streaming to client) ---
    const controller = new AbortController();
    req.on('close', () => controller.abort());

    const upstream = await streamChatCompletion({
      model,
      messages,
      signal: controller.signal,
    });

    if (!upstream.body) {
      res.status(502).json({ error: 'No response from AI service' });
      return;
    }

    // Collect entire response text
    let fullResponse = '';
    const parser = createParser({
      onEvent(event: EventSourceMessage) {
        if (event.data === '[DONE]') return;
        try {
          const parsed = JSON.parse(event.data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) fullResponse += content;
        } catch {
          /* skip malformed SSE */
        }
      },
    });

    const reader = (upstream.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();

    try {
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch (streamErr: any) {
      if (streamErr?.name === 'AbortError') return;
      console.error('Scan stream error:', streamErr);
      res.status(502).json({ error: 'AI service is temporarily unavailable' });
      return;
    }

    // --- Parse AI response as JSON ---
    try {
      // Strip markdown code fences if present
      const cleaned = fullResponse.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const suggestions = JSON.parse(cleaned);
      if (!Array.isArray(suggestions)) {
        res.json({ suggestions: [], error: 'Could not parse AI response' });
        return;
      }
      // Increment usage only on successful parse
      await prisma.user.update({
        where: { id: req.userId },
        data: { currentMonthUsage: { increment: 1 } },
      });

      // TEL-01: Log telemetry for each ghost edge suggestion (fire-and-forget)
      for (const suggestion of suggestions) {
        const distance = computeGraphDistance(graph.nodes, graph.edges, suggestion.source, suggestion.target);
        prisma.telemetryEvent.create({
          data: {
            eventType: 'ghost_edge_generated',
            personaUsed: advisor.name,
            sessionId: req.body.sessionId || 'unknown',
            userId: req.userId!,
            metadata: { distance_between_nodes: distance, label: suggestion.label },
          },
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        }).catch(() => {}); // fire-and-forget, silent failure
      }

      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [], error: 'Could not parse AI response' });
    }
  } catch (err: any) {
    console.error('AI scan error:', err);
    res.status(502).json({ error: 'AI service is temporarily unavailable' });
  }
});

// ── POST /provoke — streamed provocation question (SSE) ────────────────────

router.post('/provoke', async (req: AuthRequest, res: Response) => {
  const { graph, advisorId } = req.body;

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

    // --- Determine model ---
    const model = advisor.model || DEFAULT_MODEL;

    // --- Serialize graph and build prompt ---
    const graphContext = serializeGraphToString(graph.nodes, graph.edges);
    const messages = buildProvocationMessages(advisor.systemPrompt, graphContext);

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
    let provokeStreamSuccess = false;
    const parser = createParser({
      onEvent(event: EventSourceMessage) {
        if (event.data === '[DONE]') {
          provokeStreamSuccess = true;
          res.write('data: [DONE]\n\n');
          return;
        }
        res.write(`data: ${event.data}\n\n`);
      },
    });

    const reader = (upstream.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();

    try {
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch (streamErr: any) {
      if (streamErr?.name === 'AbortError') return;
      console.error('Provoke stream error:', streamErr);
      res.write(`data: ${JSON.stringify({ error: { message: 'AI is temporarily unavailable' } })}\n\n`);
    }

    // Increment usage only on successful stream completion
    if (provokeStreamSuccess) {
      await prisma.user.update({
        where: { id: req.userId },
        data: { currentMonthUsage: { increment: 1 } },
      });
    }

    if (!res.writableEnded) {
      res.end();
    }
  } catch (err: any) {
    console.error('AI provoke error:', err);
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: { message: 'AI is temporarily unavailable' } })}\n\n`);
      res.end();
    } else {
      res.status(502).json({ error: 'AI service is temporarily unavailable' });
    }
  }
});

export default router;
