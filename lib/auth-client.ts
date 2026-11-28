"use client";

import { useAuth } from "@clerk/nextjs";
import { isLocalClerkFallback, isLocalMode } from "@/lib/clerk-config";

export const LOCAL_USER_ID = "local-user";

/**
 * Clerk's useAuth when Clerk is configured; otherwise a fixed answer
 * (local mode = signed in as the single laptop user, fallback = signed out).
 * The branch is a build-time constant, so the hook order never changes at runtime.
 */
export function useOptionalAuth(): { userId: string | null | undefined; isSignedIn: boolean | undefined } {
  if (isLocalClerkFallback) {
    return isLocalMode ? { userId: LOCAL_USER_ID, isSignedIn: true } : { userId: null, isSignedIn: false };
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { userId, isSignedIn } = useAuth();
  return { userId, isSignedIn };
}
