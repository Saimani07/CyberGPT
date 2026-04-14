// app/api/chats/[chatId]/route.ts
// GET /api/chats/:chatId — get full chat with messages
// PATCH /api/chats/:chatId — rename, pin, archive
// DELETE /api/chats/:chatId — delete chat

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { getUserIdOrThrow } from "@/lib/auth/get-session";

interface Params {
  params: { chatId: string };
}

// ── Ownership check helper ────────────────────────────────────────────────────

async function ownedChatOrThrow(chatId: string, userId: string) {
  const chat = await prisma.chat.findFirst({
    where: { id: chatId, userId },
  });
  if (!chat) throw new Error("NOT_FOUND");
  return chat;
}

// ── GET ───────────────────────────────────────────────────────────────────────

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const userId = await getUserIdOrThrow();
    const chat = await prisma.chat.findFirst({
      where: { id: params.chatId, userId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    return NextResponse.json({ data: chat });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch chat" }, { status: 500 });
  }
}

// ── PATCH ─────────────────────────────────────────────────────────────────────

const updateChatSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  model: z.string().optional(),
  pinned: z.boolean().optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const userId = await getUserIdOrThrow();
    await ownedChatOrThrow(params.chatId, userId);

    const body = await req.json();
    const parsed = updateChatSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const updated = await prisma.chat.update({
      where: { id: params.chatId },
      data: parsed.data,
    });

    return NextResponse.json({ data: updated });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update chat" }, { status: 500 });
  }
}

// ── DELETE ────────────────────────────────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const userId = await getUserIdOrThrow();
    await ownedChatOrThrow(params.chatId, userId);

    // Cascade deletes messages due to Prisma schema
    await prisma.chat.delete({ where: { id: params.chatId } });

    return NextResponse.json({ message: "Chat deleted" });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to delete chat" }, { status: 500 });
  }
}
