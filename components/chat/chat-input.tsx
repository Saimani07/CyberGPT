// components/chat/chat-input.tsx
"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Square, Paperclip, Mic } from "lucide-react";
import { useChatStore } from "@/lib/store/chat-store";
import { useChatStream } from "@/lib/hooks/use-chat-stream";
import { cn } from "@/lib/utils/helpers";

interface ChatInputProps {
  chatId?: string; // undefined on new chat page
}

export function ChatInput({ chatId }: ChatInputProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { streamState } = useChatStore();
  const { sendMessage, abortStream } = useChatStream();

  const isStreaming = streamState.status === "streaming";
  const canSend = input.trim().length > 0 && !isStreaming;

  // Auto-resize textarea
  const resizeTextarea = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [input, resizeTextarea]);

  // Focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, [chatId]);

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    // Reset textarea height
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    await sendMessage(trimmed);
    // Refocus after send
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [input, isStreaming, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter to send, Shift+Enter for new line
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Escape to abort stream
    if (e.key === "Escape" && isStreaming) {
      abortStream();
    }
  };

  return (
    <div className="flex-shrink-0 border-t border-[rgb(var(--border))] bg-[rgb(var(--background))]">
      <div className="max-w-3xl mx-auto px-4 py-4">
        {/* ── Input box ─────────────────────────────────────────── */}
        <div className={cn(
          "relative flex items-end gap-2 bg-[rgb(var(--input-bg))] rounded-2xl",
          "border border-[rgb(var(--border))] transition-all duration-200",
          "focus-within:ring-1 focus-within:ring-[rgb(var(--accent))] focus-within:border-[rgb(var(--accent))]"
        )}>
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? "Generating response…" : "Message ChatGPT"}
            disabled={isStreaming}
            rows={1}
            className="flex-1 bg-transparent px-4 py-4 text-[15px] text-[rgb(var(--foreground))]
                       placeholder-[rgb(var(--muted))] focus:outline-none resize-none
                       max-h-[200px] overflow-y-auto leading-6 disabled:opacity-50"
          />

          {/* Send / Stop button */}
          <div className="flex-shrink-0 p-2">
            <AnimatePresence mode="wait">
              {isStreaming ? (
                <motion.button
                  key="stop"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={abortStream}
                  className="w-9 h-9 rounded-xl bg-white/90 text-black flex items-center
                             justify-center hover:bg-white transition-colors"
                  title="Stop generating (Esc)"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </motion.button>
              ) : (
                <motion.button
                  key="send"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={handleSend}
                  disabled={!canSend}
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150",
                    canSend
                      ? "bg-white text-black hover:bg-white/90 cursor-pointer"
                      : "bg-white/10 text-[rgb(var(--muted))] cursor-not-allowed"
                  )}
                  title="Send message (Enter)"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ── Footer hints ──────────────────────────────────────── */}
        <p className="text-center text-xs text-[rgb(var(--muted))] mt-3 opacity-60">
          <span>Enter to send · Shift+Enter for new line · Esc to stop</span>
        </p>
      </div>
    </div>
  );
}
