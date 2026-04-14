// lib/store/chat-store.ts
// Global state management with Zustand

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { ChatStore, UIMessage, ChatWithLastMessage, StreamState } from "@/types";
import type { Chat } from "@prisma/client";

const initialStreamState: StreamState = {
  status: "idle",
  content: "",
};

export const useChatStore = create<ChatStore>()(
  devtools(
    (set, get) => ({
      // ── Initial state ─────────────────────────────────────────────
      chats: [],
      activeChatId: null,
      messages: [],
      streamState: initialStreamState,
      selectedModel: "gpt-4o",
      searchQuery: "",
      isLoadingChats: false,
      isLoadingMessages: false,
      sidebarOpen: true,

      // ── Actions ───────────────────────────────────────────────────

      setChats: (chats) => set({ chats }),

      setActiveChatId: (id) =>
        set({ activeChatId: id, messages: [], streamState: initialStreamState }),

      setMessages: (messages) => set({ messages }),

      addMessage: (message) =>
        set((state) => ({ messages: [...state.messages, message] })),

      /**
       * Append a token chunk to the last (streaming) message.
       * Called on every SSE token event.
       */
      updateStreamingMessage: (content) =>
        set((state) => {
          const messages = [...state.messages];
          const lastIdx = messages.length - 1;
          if (lastIdx >= 0 && messages[lastIdx].isStreaming) {
            messages[lastIdx] = {
              ...messages[lastIdx],
              content: messages[lastIdx].content + content,
            };
          }
          return { messages };
        }),

      /**
       * Replace the placeholder streaming message with the final saved message.
       */
      finalizeStreamingMessage: (message) =>
        set((state) => {
          const messages = state.messages.map((m) =>
            m.isStreaming ? { ...message, isStreaming: false } : m
          );
          return {
            messages,
            streamState: { status: "complete", content: message.content },
          };
        }),

      setStreamState: (partial) =>
        set((state) => ({
          streamState: { ...state.streamState, ...partial },
        })),

      setSelectedModel: (model) => set({ selectedModel: model }),

      setSearchQuery: (query) => set({ searchQuery: query }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      addChatToList: (chat) =>
        set((state) => ({ chats: [chat, ...state.chats] })),

      updateChatInList: (chatId, updates) =>
        set((state) => ({
          chats: state.chats.map((c) =>
            c.id === chatId ? { ...c, ...updates } : c
          ),
        })),

      removeChatFromList: (chatId) =>
        set((state) => ({
          chats: state.chats.filter((c) => c.id !== chatId),
          activeChatId:
            state.activeChatId === chatId ? null : state.activeChatId,
          messages:
            state.activeChatId === chatId ? [] : state.messages,
        })),

      reset: () =>
        set({
          activeChatId: null,
          messages: [],
          streamState: initialStreamState,
        }),
    }),
    { name: "ChatStore" }
  )
);
