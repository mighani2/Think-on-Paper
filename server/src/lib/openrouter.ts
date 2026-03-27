/**
 * OpenRouter Streaming Client — thin wrapper around the OpenRouter chat API.
 *
 * Sends requests with streaming enabled and returns the raw Response
 * so the caller can pipe SSE chunks to the client.
 */

import type { ChatMessage } from './prompts.js';

// ── Config ──────────────────────────────────────────────────────────────────

export const DEFAULT_MODEL = process.env.DEFAULT_MODEL || 'google/gemini-2.5-flash';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ── Types ───────────────────────────────────────────────────────────────────

export interface StreamOptions {
  model: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}

// ── Public API ──────────────────────────────────────────────────────────────

/**
 * Send a streaming chat completion request to OpenRouter.
 * Returns the raw fetch Response whose body is an SSE stream.
 *
 * The caller is responsible for parsing the stream (eventsource-parser)
 * and forwarding chunks to the client.
 *
 * Pass an AbortSignal to cancel the upstream request when the client
 * disconnects (avoids wasting credits).
 */
export async function streamChatCompletion({
  model,
  messages,
  signal,
}: StreamOptions): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not set');
  }

  const appUrl = process.env.APP_URL || 'http://localhost:5173';

  const response = await fetch(OPENROUTER_BASE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': appUrl,
      'X-Title': 'Think on Paper',
    },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });

  if (!response.ok) {
    const errorMessage = 'AI service is temporarily unavailable';
    try {
      const errorBody = await response.json();
      // Log full error for debugging, return friendly message
      console.error('OpenRouter error:', errorBody);
    } catch {
      // Could not parse error body — use generic message
    }
    throw new Error(errorMessage);
  }

  return response;
}
