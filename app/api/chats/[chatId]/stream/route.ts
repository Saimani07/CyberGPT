// app/api/chats/[chatId]/stream/route.ts
// POST /api/chats/:chatId/stream
// Streams OpenAI completion tokens via SSE, saves the result to DB.
// Runs on Edge runtime for minimal latency.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";
import prisma from "@/lib/db/prisma";
import { createChatStream, messagesToOpenAI, validateModel } from "@/lib/ai/openai";
import { rateLimit, RATE_LIMITS } from "@/lib/utils/rate-limit";
import { sanitizeInput } from "@/lib/utils/helpers";

// Edge runtime — lowest latency for streaming
export const runtime = "edge";

interface Params {
  params: { chatId: string };
}

const streamSchema = z.object({
  model: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: Params) {
  // ── Auth ──────────────────────────────────────────────────────────
  // Note: getServerSession works in edge runtime with JWT strategy
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // ── Rate limit ─────────────────────────────────────────────────────
  const rl = rateLimit(userId, RATE_LIMITS.chat);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before sending more messages." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(rl.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(rl.resetAt),
        },
      }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = streamSchema.safeParse(body);
    const model = validateModel(parsed.success ? parsed.data.model ?? "gpt-4o" : "gpt-4o");

    // ── Verify chat ownership ───────────────────────────────────────
    const chat = await prisma.chat.findFirst({
      where: { id: params.chatId, userId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          select: { role: true, content: true },
        },
      },
    });

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    if (chat.messages.length === 0) {
      return NextResponse.json({ error: "No messages to respond to" }, { status: 400 });
    }

    // ── Prepare messages for OpenAI ─────────────────────────────────
    const openAIMessages = messagesToOpenAI(chat.messages);

    // ── Create the SSE stream ────────────────────────────────────────
    const stream = await createChatStream({
      model,
      messages: openAIMessages,
      signal: req.signal,
    });

    // ── Intercept stream to save assistant message after completion ──
    // We need to tee the stream: one copy goes to the client,
    // the other is used to capture the full content for DB persistence.
    const [clientStream, captureStream] = stream.tee();

    // Background task: read the capture stream, save to DB when done
    (async () => {
      const reader = captureStream.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value, { stream: true });
          const lines = text.split("\n\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const event = JSON.parse(line.slice(6));
              if (event.type === "token") {
                fullContent += event.content;
              } else if (event.type === "done") {
                fullContent = event.content;
                if (event.usage) usage = event.usage;
              }
            } catch {}
          }
        }

        // Save assistant message to DB (fire and forget)
        if (fullContent) {
          await prisma.$transaction([
            prisma.message.create({
              data: {
                chatId: params.chatId,
                role: "assistant",
                content: fullContent,
                model,
                promptTokens: usage.promptTokens,
                completionTokens: usage.completionTokens,
                totalTokens: usage.totalTokens,
              },
            }),
            prisma.chat.update({
              where: { id: params.chatId },
              data: {
                lastMsgAt: new Date(),
                updatedAt: new Date(),
                totalTokens: { increment: usage.totalTokens },
              },
            }),
            prisma.user.update({
              where: { id: userId },
              data: {
                totalTokensUsed: { increment: usage.totalTokens },
                messageCount: { increment: 1 },
              },
            }),
          ]);
        }
      } catch (saveError) {
        console.error("[STREAM SAVE ERROR]", saveError);
      }
    })();

    // ── Return SSE response ──────────────────────────────────────────
    return new Response(clientStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no", // Disable Nginx buffering
        "X-RateLimit-Remaining": String(rl.remaining),
      },
    });
  } catch (error: any) {
    console.error("[STREAM ERROR]", error);
    return NextResponse.json(
      { error: "Stream failed. Please try again." },
      { status: 500 }
    );
  }
}
