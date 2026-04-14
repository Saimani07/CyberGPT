// lib/utils/helpers.ts
// Common utility functions

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS class names with conflict resolution.
 * Usage: cn("px-4 py-2", condition && "bg-blue-500", className)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a date relative to now (e.g. "2 hours ago", "yesterday", "Mar 5")
 */
export function formatRelativeDate(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;

  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Format token count for display (e.g. 1200 → "1.2k")
 */
export function formatTokenCount(count: number): string {
  if (count < 1000) return count.toString();
  return `${(count / 1000).toFixed(1)}k`;
}

/**
 * Truncate text to a maximum length with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "…";
}

/**
 * Generate a chat title from the first message content.
 * Takes first 60 chars, cleaned up.
 */
export function generateChatTitle(firstMessage: string): string {
  const cleaned = firstMessage
    .replace(/```[\s\S]*?```/g, "[code]")
    .replace(/\n+/g, " ")
    .trim();

  return truncate(cleaned, 60) || "New Chat";
}

/**
 * Sanitize user input — strips leading/trailing whitespace, limits length
 */
export function sanitizeInput(input: string, maxLength = 32000): string {
  return input.trim().slice(0, maxLength);
}

/**
 * Group chats by date bucket for sidebar display
 */
export function groupByDate<T extends { updatedAt: Date | string }>(
  items: T[]
): Record<string, T[]> {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const lastWeek = new Date(today.getTime() - 7 * 86400000);
  const lastMonth = new Date(today.getTime() - 30 * 86400000);

  return items.reduce<Record<string, T[]>>((groups, item) => {
    const date = new Date(item.updatedAt);
    let bucket: string;

    if (date >= today) {
      bucket = "Today";
    } else if (date >= yesterday) {
      bucket = "Yesterday";
    } else if (date >= lastWeek) {
      bucket = "Previous 7 days";
    } else if (date >= lastMonth) {
      bucket = "Previous 30 days";
    } else {
      bucket = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    if (!groups[bucket]) groups[bucket] = [];
    groups[bucket].push(item);
    return groups;
  }, {});
}

/**
 * Debounce helper for search inputs
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Check if a string looks like code (has ``` fences)
 */
export function containsCode(text: string): boolean {
  return /```[\s\S]*?```/.test(text);
}

/**
 * Extract first line of text for preview
 */
export function firstLine(text: string): string {
  return text.split("\n")[0].trim();
}
