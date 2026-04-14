// app/(dashboard)/chat/[chatId]/page.tsx
// Server component — fetches chat data, passes to client ChatView

import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/get-session";
import prisma from "@/lib/db/prisma";
import { ChatView } from "@/components/chat/chat-view";
import type { Metadata } from "next";

interface Props {
  params: { chatId: string };
}

// Dynamic metadata per chat
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const session = await requireAuth().catch(() => null);
  if (!session) return { title: "Chat" };

  const chat = await prisma.chat.findFirst({
    where: { id: params.chatId, userId: session.id },
    select: { title: true },
  });

  return { title: chat?.title ?? "Chat" };
}

export default async function ChatPage({ params }: Props) {
  const user = await requireAuth();

  // Load chat with all messages
  const chat = await prisma.chat.findFirst({
    where: { id: params.chatId, userId: user.id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 100, // Load first 100; use infinite scroll for more
      },
    },
  });

  if (!chat) notFound();

  return <ChatView chat={chat} />;
}
