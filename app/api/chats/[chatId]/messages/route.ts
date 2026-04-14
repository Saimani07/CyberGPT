// app/api/chats/[chatId]/messages/route.ts
// GET /api/chats/:chatId/messages — paginated message history
// POST /api/chats/:chatId/messages — save a message
// PATCH /api/chats/:chatId/messages/:messageId — edit a message

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { getUserIdOrThrow } from "@/lib/auth/get-session";

interface Params {
  params: { chatId: string };
}

// ── GET — paginated messages ───────────────────────────────────────────────────

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const userId = await getUserIdOrThrow();

    // Verify ownership
    const chat = await prisma.chat.findFirst({
      where: { id: params.chatId, userId },
      select: { id: true },
    });
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get("cursor"); // last message ID for pagination
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 100);

    const messages = await prisma.message.findMany({
      where: { chatId: params.chatId },
      orderBy: { createdAt: "asc" },
      take: limit,
      ...(cursor
        ? {
            cursor: { id: cursor },
            skip: 1, // skip the cursor itself
          }
        : {}),
    });

    const nextCursor =
      messages.length === limit ? messages[messages.length - 1].id : null;

    return NextResponse.json({
      data: messages,
      meta: { nextCursor, hasMore: !!nextCursor },
    });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

// ── POST — save a single message ─────────────────────────────────────────────

const createMessageSchema = z.object({
  content: z.string().min(1).max(32000),
  role: z.enum(["user", "assistant", "system"]),
  model: z.string().optional(),
  promptTokens: z.number().optional(),
  completionTokens: z.number().optional(),
  totalTokens: z.number().optional(),
});

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const userId = await getUserIdOrThrow();

    // Verify chat ownership
    const chat = await prisma.chat.findFirst({
      where: { id: params.chatId, userId },
      select: { id: true },
    });
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = createMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { content, role, model, promptTokens = 0, completionTokens = 0, totalTokens = 0 } =
      parsed.data;

    // Create message + update chat timestamps in a transaction
    const message = await prisma.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          chatId: params.chatId,
          content,
          role,
          model,
          promptTokens,
          completionTokens,
          totalTokens,
        },
      });

      await tx.chat.update({
        where: { id: params.chatId },
        data: {
          lastMsgAt: new Date(),
          updatedAt: new Date(),
          totalTokens: { increment: totalTokens },
        },
      });

      if (totalTokens > 0) {
        await tx.user.update({
          where: { id: userId },
          data: {
            totalTokensUsed: { increment: totalTokens },
            messageCount: { increment: 1 },
          },
        });
      }

      return msg;
    });

    return NextResponse.json({ data: message }, { status: 201 });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
  }
}
