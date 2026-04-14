// lib/ai/openai.ts
// OpenAI client and streaming utilities

import OpenAI from "openai";
import { Message } from "@prisma/client";

// ── Singleton client (key is server-only) ─────────────────────────────────────

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    _client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      maxRetries: 2,
    });
  }
  return _client;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface StreamOptions {
  model: string;
  messages: ChatMessage[];
  systemPrompt?: string;
  signal?: AbortSignal;
  onToken?: (token: string) => void;
  onComplete?: (fullContent: string, usage: TokenUsage) => void;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

// ── System prompt ─────────────────────────────────────────────────────────────

export const DEFAULT_SYSTEM_PROMPT = `You are a helpful, harmless, and honest AI assistant. 
You provide accurate, thoughtful responses and can help with a wide range of tasks including writing, analysis, coding, math, and creative work.
When writing code, always use markdown code blocks with the appropriate language identifier.
Be concise but thorough. If you're unsure about something, say so.`;

// ── Convert Prisma messages to OpenAI format ──────────────────────────────────

export function messagesToOpenAI(messages: Pick<Message, "role" | "content">[]): ChatMessage[] {
  return messages.map((m) => ({
    role: m.role as "user" | "assistant" | "system",
    content: m.content,
  }));
}

// ── Stream completion ─────────────────────────────────────────────────────────

/**
 * Creates a streaming chat completion.
 * Returns a ReadableStream of text chunks.
 * 
 * Used in Edge runtime API routes — transfers responsibility
 * of streaming directly to the HTTP response.
 */
export async function createChatStream(options: StreamOptions): Promise<ReadableStream<Uint8Array>> {
  const client = getClient();

  const systemMessage: ChatMessage = {
    role: "system",
    content: options.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
  };

  const allMessages = [systemMessage, ...options.messages];

  const stream = await client.chat.completions.create(
    {
      model: options.model,
      messages: allMessages,
      stream: true,
      temperature: 0.7,
      max_tokens: 4096,
    },
    {
      signal: options.signal,
    }
  );

  const encoder = new TextEncoder();

  // Transform OpenAI stream into SSE format for the client
  return new ReadableStream({
    async start(controller) {
      let fullContent = "";
      let usage: TokenUsage = {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      };

      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content ?? "";

          if (delta) {
            fullContent += delta;

            // SSE format: "data: {content}\n\n"
            const sseData = `data: ${JSON.stringify({ type: "token", content: delta })}\n\n`;
            controller.enqueue(encoder.encode(sseData));
          }

          // Capture usage from the final chunk
          if (chunk.usage) {
            usage = {
              promptTokens: chunk.usage.prompt_tokens,
              completionTokens: chunk.usage.completion_tokens,
              totalTokens: chunk.usage.total_tokens,
            };
          }

          // Check for stream completion
          if (chunk.choices[0]?.finish_reason === "stop") {
            const doneData = `data: ${JSON.stringify({
              type: "done",
              content: fullContent,
              usage,
            })}\n\n`;
            controller.enqueue(encoder.encode(doneData));
          }
        }
      } catch (error: any) {
        if (error.name === "AbortError" || options.signal?.aborted) {
          const abortData = `data: ${JSON.stringify({ type: "aborted" })}\n\n`;
          controller.enqueue(encoder.encode(abortData));
        } else {
          const errorData = `data: ${JSON.stringify({
            type: "error",
            message: error.message ?? "Stream failed",
          })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
        }
      } finally {
        controller.close();
      }
    },
  });
}

// ── Validate model ────────────────────────────────────────────────────────────

const ALLOWED_MODELS = new Set(["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"]);

export function validateModel(model: string): string {
  if (ALLOWED_MODELS.has(model)) return model;
  return "gpt-4o"; // fallback
}
