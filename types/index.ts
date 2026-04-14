// types/index.ts
// All shared TypeScript types for the application

import { Chat, Message, MessageRole, User } from "@prisma/client";

// ─── Re-exports from Prisma ───────────────────────────────────────────────────

export type { Chat, Message, MessageRole, User };

// ─── Extended types ───────────────────────────────────────────────────────────

export type ChatWithMessages = Chat & {
  messages: Message[];
};

export type ChatWithLastMessage = Chat & {
  messages: Pick<Message, "content" | "role" | "createdAt">[];
  _count: { messages: number };
};

// ─── API Payloads ──────────────────────────────────────────────────────────────

export interface CreateChatPayload {
  title?: string;
  model?: string;
  message: string; // first message content
}

export interface SendMessagePayload {
  chatId: string;
  content: string;
  model: string;
}

export interface UpdateChatPayload {
  title?: string;
  model?: string;
  pinned?: boolean;
  archived?: boolean;
}

// ─── API Responses ────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ─── Streaming ────────────────────────────────────────────────────────────────

export type StreamStatus = "idle" | "streaming" | "complete" | "error" | "aborted";

export interface StreamState {
  status: StreamStatus;
  content: string;
  error?: string;
  abortController?: AbortController;
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export interface UIMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
  isStreaming?: boolean;
  model?: string;
  totalTokens?: number;
  error?: boolean;
}

// ─── Models ───────────────────────────────────────────────────────────────────

export interface ModelOption {
  id: string;
  name: string;
  description: string;
  contextWindow: number;
  maxOutput: number;
}

export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    description: "Most capable, multimodal",
    contextWindow: 128000,
    maxOutput: 4096,
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    description: "Fast and affordable",
    contextWindow: 128000,
    maxOutput: 16384,
  },
  {
    id: "gpt-3.5-turbo",
    name: "GPT-3.5 Turbo",
    description: "Legacy, very fast",
    contextWindow: 16385,
    maxOutput: 4096,
  },
];

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export interface ChatStore {
  // State
  chats: ChatWithLastMessage[];
  activeChatId: string | null;
  messages: UIMessage[];
  streamState: StreamState;
  selectedModel: string;
  searchQuery: string;
  isLoadingChats: boolean;
  isLoadingMessages: boolean;
  sidebarOpen: boolean;

  // Actions
  setChats: (chats: ChatWithLastMessage[]) => void;
  setActiveChatId: (id: string | null) => void;
  setMessages: (messages: UIMessage[]) => void;
  addMessage: (message: UIMessage) => void;
  updateStreamingMessage: (content: string) => void;
  finalizeStreamingMessage: (message: UIMessage) => void;
  setStreamState: (state: Partial<StreamState>) => void;
  setSelectedModel: (model: string) => void;
  setSearchQuery: (query: string) => void;
  setSidebarOpen: (open: boolean) => void;
  addChatToList: (chat: ChatWithLastMessage) => void;
  updateChatInList: (chatId: string, updates: Partial<Chat>) => void;
  removeChatFromList: (chatId: string) => void;
  reset: () => void;
}
