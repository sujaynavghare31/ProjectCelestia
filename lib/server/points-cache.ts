import { TtlLruCache } from "@/lib/server/lru-cache";

export const POINTS_CACHE_MAX_ENTRIES = 256;
export const pointsCache = new TtlLruCache<unknown>(POINTS_CACHE_MAX_ENTRIES, 30 * 24 * 60 * 60 * 1000);
