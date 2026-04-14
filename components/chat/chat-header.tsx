// components/chat/chat-header.tsx
"use client";

import { useState } from "react";
import { Menu, ChevronDown, Check, Share2 } from "lucide-react";
import { useChatStore } from "@/lib/store/chat-store";
import { AVAILABLE_MODELS } from "@/types";
import type { Chat } from "@prisma/client";
import toast from "react-hot-toast";

interface ChatHeaderProps {
  chat: Chat;
}

export function ChatHeader({ chat }: ChatHeaderProps) {
  const { sidebarOpen, setSidebarOpen, selectedModel, setSelectedModel, streamState } = useChatStore();
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const currentModel = AVAILABLE_MODELS.find((m) => m.id === selectedModel) ?? AVAILABLE_MODELS[0];

  const handleModelChange = async (modelId: string) => {
    if (streamState.status === "streaming") return;
    setSelectedModel(modelId);
    setModelMenuOpen(false);
    // Persist to DB
    await fetch(`/api/chats/${chat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: modelId }),
    });
  };

  return (
    <header className="flex items-center gap-3 px-4 py-3 border-b border-[rgb(var(--border))] flex-shrink-0">
      {/* Sidebar toggle */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg hover:bg-white/10 text-[rgb(var(--muted))] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}
      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="p-2 rounded-lg hover:bg-white/10 text-[rgb(var(--muted))] transition-colors md:flex hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}

      {/* Model selector */}
      <div className="relative">
        <button
          onClick={() => setModelMenuOpen(!modelMenuOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/10
                     text-sm font-semibold transition-colors group"
          disabled={streamState.status === "streaming"}
        >
          {currentModel.name}
          <ChevronDown className="w-3.5 h-3.5 text-[rgb(var(--muted))] group-hover:text-[rgb(var(--foreground))] transition-colors" />
        </button>

        {modelMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setModelMenuOpen(false)}
            />
            <div className="absolute top-10 left-0 z-50 bg-[rgb(var(--input-bg))] border
                            border-[rgb(var(--border))] rounded-xl shadow-2xl w-72 py-2">
              {AVAILABLE_MODELS.map((model) => (
                <button
                  key={model.id}
                  onClick={() => handleModelChange(model.id)}
                  className="flex items-start gap-3 w-full px-4 py-3 hover:bg-white/5 text-left transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[rgb(var(--foreground))]">
                        {model.name}
                      </span>
                      {selectedModel === model.id && (
                        <Check className="w-3.5 h-3.5 text-[rgb(var(--accent))]" />
                      )}
                    </div>
                    <p className="text-xs text-[rgb(var(--muted))] mt-0.5">{model.description}</p>
                    <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
                      {(model.contextWindow / 1000).toFixed(0)}k context
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex-1" />

      {/* Share button (UI only) */}
      <button
        onClick={() => {
          navigator.clipboard.writeText(window.location.href);
          toast.success("Link copied!");
        }}
        className="p-2 rounded-lg hover:bg-white/10 text-[rgb(var(--muted))] transition-colors"
        title="Copy link"
      >
        <Share2 className="w-4 h-4" />
      </button>
    </header>
  );
}
