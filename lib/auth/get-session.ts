// lib/auth/get-session.ts
// Server-side session helpers

import { getServerSession } from "next-auth";
import { authOptions } from "./auth-options";
import { redirect } from "next/navigation";

/**
 * Get session in Server Components / Route Handlers.
 * Returns null if not authenticated.
 */
export async function getSession() {
  return getServerSession(authOptions);
}

/**
 * Get the current user's ID, or redirect to /login.
 * Use this in protected Server Components.
 */
export async function requireAuth() {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return session.user;
}

/**
 * Get the current user's ID from a session.
 * Throws 401 in API routes if not authenticated.
 */
export async function getUserIdOrThrow(): Promise<string> {
  const session = await getSession();

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  return session.user.id;
}
