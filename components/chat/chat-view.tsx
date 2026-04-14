// components/chat/chat-view.tsx
// Main chat interface — loads server data into Zustand, renders messages
"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChatStore } from "@/lib/store/chat-store";
import { ChatHeader } from "./chat-header";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import type { ChatWithMessages } from "@/types";
import type { UIMessage } from "@/types";

interface ChatViewProps {
  chat: ChatWithMessages;
}

export function ChatView({ chat }: ChatViewProps) {
  const { setActiveChatId, setMessages, selectedModel, setSelectedModel } = useChatStore();
  const initialized = useRef(false);

  // ── Hydrate store from server-fetched data ────────────────────
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    setActiveChatId(chat.id);

    // Convert Prisma messages to UI messages
    const uiMessages: UIMessage[] = chat.messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
      model: m.model ?? undefined,
      totalTokens: m.totalTokens ?? undefined,
    }));
    setMessages(uiMessages);

    // Use the chat's saved model
    if (chat.model !== selectedModel) {
      setSelectedModel(chat.model);
    }
  }, [chat.id]); // Only run when chatId changes

  return (
    <div className="flex flex-col h-full min-h-0">
      <ChatHeader chat={chat} />
      <MessageList />
      <ChatInput chatId={chat.id} />
    </div>
  );
}
