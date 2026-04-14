// components/chat/typing-indicator.tsx
"use client";

import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="flex gap-4 py-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                      bg-[#19C37D]/20 border border-[#19C37D]/30">
        <Bot className="w-4 h-4 text-[#19C37D]" />
      </div>
      <div className="flex items-center gap-1 py-3 px-1">
        <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
        <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
        <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
      </div>
    </div>
  );
}
