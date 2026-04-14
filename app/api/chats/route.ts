// app/api/chats/route.ts
// GET /api/chats — list user's chats
// POST /api/chats — create a new chat (with first message)
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { getUserIdOrThrow } from "@/lib/auth/get-session";
import { rateLimit, RATE_LIMITS } from "@/lib/utils/rate-limit";
import { sanitizeInput, generateChatTitle } from "@/lib/utils/helpers";

// ── GET /api/chats ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const userId = await getUserIdOrThrow();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 100);
    const skip = (page - 1) * limit;

    const where = {
      userId,
      archived: false,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { messages: { some: { content: { contains: search, mode: "insensitive" as const } } } },
            ],
          }
        : {}),
    };

    const [chats, total] = await Promise.all([
      prisma.chat.findMany({
        where,
        orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
        skip,
        take: limit,
        include: {
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { content: true, role: true, createdAt: true },
          },
          _count: { select: { messages: true } },
        },
      }),
      prisma.chat.count({ where }),
    ]);

    return NextResponse.json({
      data: chats,
      meta: { total, page, limit, hasMore: skip + limit < total },
    });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[GET /api/chats]", error);
    return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
  }
}

// ── POST /api/chats ────────────────────────────────────────────────────────────

const createChatSchema = z.object({
  title: z.string().max(200).optional(),
  model: z.string().optional(),
  message: z.string().min(1).max(32000),
});

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserIdOrThrow();

    const rl = rateLimit(userId, RATE_LIMITS.api);
    if (!rl.success) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = createChatSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.data }, { status: 400 });
    }

    const { title, model = "gpt-4o", message } = parsed.data;
    const sanitizedMessage = sanitizeInput(message);

    // Create chat + first user message in a transaction
    const chat = await prisma.$transaction(async (tx) => {
      const newChat = await tx.chat.create({
        data: {
          userId,
          title: title ?? generateChatTitle(sanitizedMessage),
          model,
        },
      });

      await tx.message.create({
        data: {
          chatId: newChat.id,
          role: "user",
          content: sanitizedMessage,
          model,
        },
      });

      return newChat;
    });

    // Return chat with shape expected by ChatWithLastMessage
    const fullChat = await prisma.chat.findUnique({
      where: { id: chat.id },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true, role: true, createdAt: true },
        },
        _count: { select: { messages: true } },
      },
    });

    return NextResponse.json({ data: fullChat }, { status: 201 });
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[POST /api/chats]", error);
    return NextResponse.json({ error: "Failed to create chat" }, { status: 500 });
  }
}
