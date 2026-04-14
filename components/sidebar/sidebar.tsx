// components/sidebar/sidebar.tsx
"use client";

import { useEffect, useCallback, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, MessageSquare, Trash2, Pencil,
  Pin, PinOff, MoreHorizontal, ChevronDown, LogOut, User, Zap
} from "lucide-react";
import { signOut } from "next-auth/react";
import toast from "react-hot-toast";
import { useChatStore } from "@/lib/store/chat-store";
import { groupByDate, truncate } from "@/lib/utils/helpers";
import type { ChatWithLastMessage } from "@/types";

interface SidebarProps {
  user: { id: string; name?: string | null; email?: string | null; image?: string | null };
}

export function Sidebar({ user }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    chats, setChats, activeChatId, setActiveChatId,
    searchQuery, setSearchQuery, removeChatFromList, updateChatInList
  } = useChatStore();

  const [loading, setLoading] = useState(true);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // ── Load chats ──────────────────────────────────────────────────
  const loadChats = useCallback(async (search = "") => {
    try {
      const res = await fetch(`/api/chats?limit=50&search=${encodeURIComponent(search)}`);
      if (res.ok) {
        const { data } = await res.json();
        setChats(data);
      }
    } catch {
      // fail silently
    } finally {
      setLoading(false);
    }
  }, [setChats]);

  useEffect(() => { loadChats(); }, [loadChats]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => loadChats(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, loadChats]);

  // ── Actions ─────────────────────────────────────────────────────
  const handleNewChat = () => {
    setActiveChatId(null);
    router.push("/");
  };

  const handleSelectChat = (chat: ChatWithLastMessage) => {
    setActiveChatId(chat.id);
    router.push(`/chat/${chat.id}`);
  };

  const handleDelete = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    if (!confirm("Delete this chat? This cannot be undone.")) return;

    removeChatFromList(chatId);
    if (pathname === `/chat/${chatId}`) router.push("/");

    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Chat deleted");
    } catch {
      toast.error("Failed to delete chat");
      loadChats(); // Reload to restore
    }
  };

  const handlePin = async (chat: ChatWithLastMessage, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    const newPinned = !chat.pinned;
    updateChatInList(chat.id, { pinned: newPinned });

    try {
      await fetch(`/api/chats/${chat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: newPinned }),
      });
    } catch {
      updateChatInList(chat.id, { pinned: chat.pinned });
    }
  };

  const startRename = (chat: ChatWithLastMessage, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setRenamingId(chat.id);
    setRenameValue(chat.title);
  };

  const submitRename = async (chatId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) { setRenamingId(null); return; }
    updateChatInList(chatId, { title: trimmed });
    setRenamingId(null);
    try {
      await fetch(`/api/chats/${chatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
    } catch {
      loadChats();
    }
  };

  // Group chats by date bucket
  const grouped = groupByDate(chats);
  const buckets = Object.keys(grouped);

  const currentChatId = pathname.startsWith("/chat/")
    ? pathname.split("/chat/")[1]
    : null;

  return (
    <div className="sidebar w-full h-full flex flex-col border-r border-[rgb(var(--border))]">
      {/* ── New Chat button ────────────────────────────────────── */}
      <div className="flex items-center gap-2 p-3">
        <button
          onClick={handleNewChat}
          className="flex-1 flex items-center gap-3 px-3 py-2.5 rounded-lg
                     text-sm text-[rgb(var(--foreground))] hover:bg-white/10
                     transition-colors duration-150 font-medium"
        >
          <svg className="w-5 h-5 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.375 2.625a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z"/>
          </svg>
          New chat
        </button>
        <button
          onClick={handleNewChat}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors text-[rgb(var(--muted))]"
          title="New chat"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* ── Search ────────────────────────────────────────────── */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[rgb(var(--muted))]" />
          <input
            type="text"
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-[rgb(var(--border))] rounded-lg
                       pl-8 pr-3 py-2 text-sm text-[rgb(var(--foreground))]
                       placeholder-[rgb(var(--muted))] focus:outline-none
                       focus:ring-1 focus:ring-[rgb(var(--accent))] transition"
          />
        </div>
      </div>

      {/* ── Chat list ──────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {loading ? (
          <div className="space-y-1 p-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="skeleton h-9 rounded-lg" style={{ opacity: 1 - i * 0.1 }} />
            ))}
          </div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-[rgb(var(--muted))] text-sm">
            <MessageSquare className="w-8 h-8 mb-2 opacity-30" />
            {searchQuery ? "No chats found" : "No chats yet"}
          </div>
        ) : (
          <AnimatePresence>
            {buckets.map((bucket) => (
              <div key={bucket} className="mb-2">
                <p className="px-3 py-1.5 text-xs font-medium text-[rgb(var(--muted))] uppercase tracking-wider">
                  {bucket}
                </p>
                {grouped[bucket].map((chat) => (
                  <motion.div
                    key={chat.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div
                      onClick={() => handleSelectChat(chat)}
                      className={`sidebar-item ${currentChatId === chat.id ? "active" : ""}`}
                    >
                      {/* Pin indicator */}
                      {chat.pinned && (
                        <Pin className="w-3 h-3 text-[rgb(var(--accent))] flex-shrink-0" />
                      )}

                      {/* Chat title or rename input */}
                      {renamingId === chat.id ? (
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={() => submitRename(chat.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") submitRename(chat.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 bg-transparent border border-[rgb(var(--accent))]
                                     rounded px-2 py-0.5 text-sm text-[rgb(var(--foreground))]
                                     focus:outline-none"
                        />
                      ) : (
                        <span className="flex-1 truncate text-sm">
                          {truncate(chat.title, 40)}
                        </span>
                      )}

                      {/* Actions menu */}
                      <div className="relative flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(openMenuId === chat.id ? null : chat.id);
                          }}
                          className="p-1 rounded hover:bg-white/10 text-[rgb(var(--muted))]"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {openMenuId === chat.id && (
                          <div
                            className="absolute right-0 top-6 z-50 bg-[rgb(var(--sidebar-bg))] border
                                       border-[rgb(var(--border))] rounded-xl shadow-xl w-44 py-1
                                       text-sm text-[rgb(var(--foreground))]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={(e) => startRename(chat, e)}
                              className="flex items-center gap-3 w-full px-3 py-2 hover:bg-white/5"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Rename
                            </button>
                            <button
                              onClick={(e) => handlePin(chat, e)}
                              className="flex items-center gap-3 w-full px-3 py-2 hover:bg-white/5"
                            >
                              {chat.pinned
                                ? <><PinOff className="w-3.5 h-3.5" /> Unpin</>
                                : <><Pin className="w-3.5 h-3.5" /> Pin</>
                              }
                            </button>
                            <div className="border-t border-[rgb(var(--border))] my-1" />
                            <button
                              onClick={(e) => handleDelete(chat.id, e)}
                              className="flex items-center gap-3 w-full px-3 py-2 hover:bg-white/5 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* ── User profile ───────────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))] p-2">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 cursor-pointer group">
          {user.image ? (
            <img src={user.image} alt="" className="w-8 h-8 rounded-full flex-shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[rgb(var(--accent))] flex items-center justify-center text-sm font-semibold flex-shrink-0">
              {user.name?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? "?"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.name ?? "User"}</p>
            <p className="text-xs text-[rgb(var(--muted))] truncate">{user.email}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-white/10
                       text-[rgb(var(--muted))] transition-all"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Close menu when clicking outside */}
      {openMenuId && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpenMenuId(null)}
        />
      )}
    </div>
  );
}
