const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

/**
 * Laptop / offline mode: set NEXT_PUBLIC_LOCAL_MODE=true (the Windows installer does this).
 * No sign-in service or database is needed; saved charts live in .local-data/profiles.json.
 */
export const isLocalMode = process.env.NEXT_PUBLIC_LOCAL_MODE === "true";

/**
 * Production Clerk keys are bound to their deployed domain and cannot initialize
 * from localhost. Keep the public portal usable locally while the developer
 * configures a Clerk development instance. Local mode and a missing key also skip Clerk.
 */
export const isLocalClerkFallback =
  isLocalMode
  || !publishableKey
  || (process.env.NODE_ENV === "development" && publishableKey.startsWith("pk_live_"));
