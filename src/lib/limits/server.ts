import "server-only";
import { MemoryLimitStore } from "./memory";
import { SupabaseLimitStore } from "./supabase";
import type { LimitStore } from "./types";

/**
 * Supabase when its URL and secret key are set, so limits hold across server
 * instances and restarts. `REPORT_STORE=memory` keeps them in this process,
 * as it does reports, so local runs and browser tests never write to the
 * database. Without Supabase they are kept in memory too.
 */
function limitStoreFromEnv(): LimitStore {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, REPORT_STORE } = process.env;
  if (REPORT_STORE !== "memory" && SUPABASE_URL && SUPABASE_SECRET_KEY) {
    return new SupabaseLimitStore(SUPABASE_URL, SUPABASE_SECRET_KEY);
  }
  // One per process: Next.js may load this module more than once.
  const holder = globalThis as { tokenwiseLimits?: MemoryLimitStore };
  holder.tokenwiseLimits ??= new MemoryLimitStore();
  return holder.tokenwiseLimits;
}

export const limitStore = limitStoreFromEnv();

/** True when the limits are shared across instances and survive restarts. */
export const limitsAreDurable = limitStore instanceof SupabaseLimitStore;
