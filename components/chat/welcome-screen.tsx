// components/chat/welcome-screen.tsx
"use client";

import { motion } from "framer-motion";
import { useChatStream } from "@/lib/hooks/use-chat-stream";
import { useChatStore } from "@/lib/store/chat-store";
import { ChatInput } from "./chat-input";
import { Menu, Sparkles, Code2, FileText, Lightbulb } from "lucide-react";

const SUGGESTIONS = [
  {
    icon: <Code2 className="w-5 h-5" />,
    label: "Write a Python script",
    prompt: "Write a Python script that reads a CSV file, calculates summary statistics for each column, and outputs a formatted report.",
  },
  {
    icon: <FileText className="w-5 h-5" />,
    label: "Summarize a topic",
    prompt: "Explain how transformer neural networks work, including the attention mechanism, in simple terms with an analogy.",
  },
  {
    icon: <Lightbulb className="w-5 h-5" />,
    label: "Brainstorm ideas",
    prompt: "Give me 10 creative and practical ideas for a SaaS product that solves a real problem for small businesses.",
  },
  {
    icon: <Sparkles className="w-5 h-5" />,
    label: "Help me write",
    prompt: "Help me write a compelling LinkedIn post about the lessons I've learned from launching my first startup.",
  },
];

export function WelcomeScreen() {
  const { sidebarOpen, setSidebarOpen } = useChatStore();
  const { sendMessage } = useChatStream();

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-[rgb(var(--border))] flex-shrink-0">
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-white/10 text-[rgb(var(--muted))] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <span className="text-sm font-semibold text-[rgb(var(--foreground))]">GPT Clone</span>
      </header>

      {/* Welcome content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="text-center mb-10"
        >
          {/* Logo */}
          <div className="w-14 h-14 rounded-2xl bg-[rgb(var(--accent))] flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[rgb(var(--accent))]/20">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[rgb(var(--foreground))] mb-2">
            How can I help you today?
          </h1>
          <p className="text-[rgb(var(--muted))] text-base">
            Ask me anything — I'm here to assist with writing, code, analysis, and more.
          </p>
        </motion.div>

        {/* Suggestion chips */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: "easeOut" }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full mb-8"
        >
          {SUGGESTIONS.map((s, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              onClick={() => sendMessage(s.prompt)}
              className="flex items-start gap-3 p-4 rounded-xl border border-[rgb(var(--border))]
                         bg-white/[0.02] hover:bg-white/[0.06] text-left transition-all duration-150
                         group"
            >
              <span className="text-[rgb(var(--muted))] group-hover:text-[rgb(var(--accent))] transition-colors mt-0.5 flex-shrink-0">
                {s.icon}
              </span>
              <div>
                <p className="text-sm font-medium text-[rgb(var(--foreground))]">{s.label}</p>
                <p className="text-xs text-[rgb(var(--muted))] mt-0.5 line-clamp-2">{s.prompt}</p>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Input fixed at bottom */}
      <ChatInput />
    </div>
  );
}
