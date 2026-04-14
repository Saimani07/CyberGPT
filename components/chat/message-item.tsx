// components/chat/message-item.tsx
"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, RotateCcw, Pencil, User, Bot } from "lucide-react";
import { motion } from "framer-motion";
import { useChatStream } from "@/lib/hooks/use-chat-stream";
import { formatRelativeDate, cn } from "@/lib/utils/helpers";
import type { UIMessage } from "@/types";

interface MessageItemProps {
  message: UIMessage;
  isLast: boolean;
}

export function MessageItem({ message, isLast }: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [hovering, setHovering] = useState(false);
  const { regenerate } = useChatStream();

  const isUser = message.role === "user";
  const isStreaming = message.isStreaming;

  const copyContent = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "group relative flex gap-4 py-4",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* ── Avatar ────────────────────────────────────────── */}
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium",
        isUser
          ? "bg-[rgb(var(--accent))]"
          : "bg-[#19C37D]/20 border border-[#19C37D]/30"
      )}>
        {isUser
          ? <User className="w-4 h-4" />
          : <Bot className="w-4 h-4 text-[#19C37D]" />
        }
      </div>

      {/* ── Message bubble ────────────────────────────────── */}
      <div className={cn(
        "flex-1 min-w-0 max-w-[85%]",
        isUser ? "items-end" : "items-start"
      )}>
        {/* Role label */}
        <div className={cn(
          "flex items-center gap-2 mb-1.5",
          isUser ? "justify-end" : "justify-start"
        )}>
          <span className="text-xs font-semibold text-[rgb(var(--muted))]">
            {isUser ? "You" : "Assistant"}
          </span>
          {message.model && !isUser && (
            <span className="text-xs text-[rgb(var(--muted))] opacity-60">
              {message.model}
            </span>
          )}
          <span className="text-xs text-[rgb(var(--muted))] opacity-50">
            {formatRelativeDate(message.createdAt)}
          </span>
        </div>

        {/* Content */}
        <div className={cn(
          "rounded-2xl px-4 py-3",
          isUser
            ? "bg-[rgb(var(--user-bubble))] border border-[rgb(var(--border))]"
            : "bg-transparent",
          message.error && "bg-red-500/10 border border-red-500/20"
        )}>
          {isUser ? (
            <p className="text-[15px] leading-7 text-[rgb(var(--foreground))] whitespace-pre-wrap">
              {message.content}
            </p>
          ) : (
            <div className="prose-chat">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  // ── Code blocks ───────────────────────────────
                  code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className ?? "");
                    const isBlock = !!match;

                    if (isBlock) {
                      return (
                        <CodeBlock
                          language={match[1]}
                          code={String(children).replace(/\n$/, "")}
                        />
                      );
                    }
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  // ── Links open in new tab ─────────────────────
                  a({ children, href, ...props }) {
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>

              {/* Streaming cursor */}
              {isStreaming && message.content.length > 0 && (
                <span className="cursor-blink" />
              )}

              {/* Streaming dots if content is empty */}
              {isStreaming && message.content.length === 0 && (
                <TypingDots />
              )}
            </div>
          )}
        </div>

        {/* ── Action buttons ─────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: hovering && !isStreaming ? 1 : 0 }}
          className={cn(
            "flex items-center gap-1 mt-1.5",
            isUser ? "justify-end" : "justify-start"
          )}
        >
          <ActionButton
            onClick={copyContent}
            title={copied ? "Copied!" : "Copy"}
            icon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          />
          {!isUser && isLast && (
            <ActionButton
              onClick={regenerate}
              title="Regenerate response"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            />
          )}
          {!isStreaming && message.totalTokens && message.totalTokens > 0 ? (
            <span className="text-xs text-[rgb(var(--muted))] opacity-40 ml-1">
              {message.totalTokens} tokens
            </span>
          ) : null}
        </motion.div>
      </div>
    </div>
  );
}

// ── Code block with copy button ───────────────────────────────────────────────

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group/code my-4">
      {/* Header bar */}
      <div className="flex items-center justify-between bg-[#1a1a1a] border-b border-[rgb(var(--border))]
                      px-4 py-2 rounded-t-xl">
        <span className="text-xs text-[rgb(var(--muted))] font-mono">{language}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))]
                     hover:text-[rgb(var(--foreground))] transition-colors"
        >
          {copied ? (
            <><Check className="w-3 h-3" /> Copied</>
          ) : (
            <><Copy className="w-3 h-3" /> Copy code</>
          )}
        </button>
      </div>

      {/* Syntax highlighted code */}
      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{
          margin: 0,
          borderRadius: "0 0 12px 12px",
          background: "#1a1a1a",
          fontSize: "13px",
          lineHeight: "1.6",
          padding: "16px",
        }}
        showLineNumbers={code.split("\n").length > 5}
        lineNumberStyle={{ color: "#555", fontSize: "11px", paddingRight: "16px" }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ── Small action button ───────────────────────────────────────────────────────

function ActionButton({
  onClick,
  title,
  icon,
}: {
  onClick: () => void;
  title: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="p-1.5 rounded-lg text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]
                 hover:bg-white/10 transition-colors"
    >
      {icon}
    </button>
  );
}

// ── Typing dots ───────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-2 px-1">
      <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
      <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
      <div className="w-2 h-2 rounded-full bg-[rgb(var(--muted))] typing-dot" />
    </div>
  );
}
