// lib/hooks/use-chat-stream.ts
// Core streaming hook — handles SSE, abort, optimistic updates

"use client";

import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useChatStore } from "@/lib/store/chat-store";
import { generateChatTitle, sanitizeInput } from "@/lib/utils/helpers";
import type { UIMessage } from "@/types";

// Generate a temporary optimistic ID
const tempId = () => `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function useChatStream() {
  const router = useRouter();
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    activeChatId,
    selectedModel,
    messages,
    addMessage,
    updateStreamingMessage,
    finalizeStreamingMessage,
    setStreamState,
    addChatToList,
    updateChatInList,
    setActiveChatId,
  } = useChatStore();

  /**
   * Send a message and stream the response.
   * Handles both new chats (no activeChatId) and existing chats.
   */
  const sendMessage = useCallback(
    async (content: string) => {
      const sanitized = sanitizeInput(content);
      if (!sanitized || useChatStore.getState().streamState.status === "streaming") {
        return;
      }

      // ── Abort any in-flight request ───────────────────────────────
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // ── Optimistic user message ───────────────────────────────────
      const userMsg: UIMessage = {
        id: tempId(),
        role: "user",
        content: sanitized,
        createdAt: new Date(),
      };
      addMessage(userMsg);

      // ── Placeholder streaming assistant message ───────────────────
      const streamingMsg: UIMessage = {
        id: tempId(),
        role: "assistant",
        content: "",
        createdAt: new Date(),
        isStreaming: true,
        model: selectedModel,
      };
      addMessage(streamingMsg);

      setStreamState({ status: "streaming", content: "", abortController: controller });

      try {
        let chatId = activeChatId;

        // ── Create new chat on first message ─────────────────────────
        if (!chatId) {
          const createRes = await fetch("/api/chats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: generateChatTitle(sanitized),
              model: selectedModel,
              message: sanitized,
            }),
            signal: controller.signal,
          });

          if (!createRes.ok) {
            throw new Error("Failed to create chat");
          }

          const { data: newChat } = await createRes.json();
          chatId = newChat.id;

          // Update store and URL
          addChatToList(newChat);
          setActiveChatId(chatId!);
          router.replace(`/chat/${chatId}`, { scroll: false });
        } else {
          // Save user message to existing chat
          await fetch(`/api/chats/${chatId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: sanitized, role: "user" }),
            signal: controller.signal,
          });
        }

        // ── Start streaming ───────────────────────────────────────────
        const streamRes = await fetch(`/api/chats/${chatId}/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: selectedModel }),
          signal: controller.signal,
        });

        if (!streamRes.ok) {
          throw new Error("Stream request failed");
        }

        if (!streamRes.body) {
          throw new Error("No response body");
        }

        // ── Read SSE stream ───────────────────────────────────────────
        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const event = JSON.parse(jsonStr);

              if (event.type === "token") {
                updateStreamingMessage(event.content);
              } else if (event.type === "done") {
                // Fetch the saved message from the DB
                const finalMsg: UIMessage = {
                  id: tempId(),
                  role: "assistant",
                  content: event.content,
                  createdAt: new Date(),
                  model: selectedModel,
                  totalTokens: event.usage?.totalTokens,
                };
                finalizeStreamingMessage(finalMsg);

                // Update chat's lastMsgAt in sidebar
                updateChatInList(chatId!, {
                  updatedAt: new Date(),
                  lastMsgAt: new Date(),
                });
              } else if (event.type === "aborted") {
                setStreamState({ status: "aborted" });
                return;
              } else if (event.type === "error") {
                throw new Error(event.message);
              }
            } catch (parseErr) {
              // Ignore malformed SSE lines
            }
          }
        }
      } catch (error: any) {
        if (error.name === "AbortError") {
          setStreamState({ status: "aborted" });
          return;
        }

        console.error("Stream error:", error);
        setStreamState({ status: "error", content: "" });

        // Replace streaming placeholder with error state
        useChatStore.setState((state) => ({
          messages: state.messages.map((m) =>
            m.isStreaming
              ? { ...m, isStreaming: false, error: true, content: "Something went wrong. Please try again." }
              : m
          ),
        }));

        toast.error("Failed to get response. Please try again.");
      }
    },
    [activeChatId, selectedModel, addMessage, updateStreamingMessage, finalizeStreamingMessage, setStreamState, addChatToList, setActiveChatId, updateChatInList, router]
  );

  /**
   * Abort the current stream.
   */
  const abortStream = useCallback(() => {
    abortControllerRef.current?.abort();
    setStreamState({ status: "aborted" });
    // Finalize whatever was streamed so far
    useChatStore.setState((state) => ({
      messages: state.messages.map((m) =>
        m.isStreaming ? { ...m, isStreaming: false } : m
      ),
    }));
  }, [setStreamState]);

  /**
   * Regenerate the last assistant response.
   */
  const regenerate = useCallback(async () => {
    const msgs = useChatStore.getState().messages;
    // Remove last assistant message
    const withoutLast = msgs.filter(
      (m, i) => !(i === msgs.length - 1 && m.role === "assistant")
    );
    useChatStore.setState({ messages: withoutLast });

    // Find the last user message
    const lastUserMsg = [...withoutLast].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;

    // Re-send using the existing chat
    await sendMessage(lastUserMsg.content);
  }, [sendMessage]);

  return { sendMessage, abortStream, regenerate };
}
