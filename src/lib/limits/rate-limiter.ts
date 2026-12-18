import { createHash } from "node:crypto";
import type { LimitStore, RateDecision, RateLimit } from "./types";

/**
 * The stored key for one visitor on one route: the scope and a hash of the
 * address, so the database never holds a raw IP address.
 */
export function limitKey(scope: string, address: string): string {
  const hash = createHash("sha256").update(address).digest("base64url");
  return `${scope}:${hash.slice(0, 32)}`;
}

/** One route's per-address limit, counted in the given store. */
export class RateLimiter {
  constructor(
    private readonly store: LimitStore,
    private readonly scope: string,
    private readonly limit: RateLimit,
  ) {}

  check(address: string, now = Date.now()): Promise<RateDecision> {
    return this.store.take(limitKey(this.scope, address), this.limit, now);
  }
}
