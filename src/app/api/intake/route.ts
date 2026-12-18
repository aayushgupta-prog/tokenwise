import { handleIntake } from "@/lib/intake/server";
import type { IntakeResponse } from "@/lib/intake/handler";
import { needsPaidTier } from "@/lib/intake/region";
import { visitorAddress } from "@/lib/server/request";

/** Far above the longest description allowed. Anything larger is refused unread when its length is declared. */
const MAX_BODY_BYTES = 16_000;

const STATUS: Record<Exclude<IntakeResponse, { ok: true }>["reason"], number> =
  {
    empty: 400,
    "too-long": 413,
    "rate-limited": 429,
    "budget-spent": 503,
    off: 503,
    region: 403,
    unavailable: 502,
    timeout: 504,
    invalid: 502,
    "no-workload": 422,
  };

function reply(
  body: IntakeResponse | { ok: false; reason: "bad-request" },
  status: number,
  headers?: HeadersInit,
) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES)
    return reply({ ok: false, reason: "too-long" }, 413);

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES)
    return reply({ ok: false, reason: "too-long" }, 413);

  let description: unknown;
  try {
    description = (JSON.parse(text) as { description?: unknown }).description;
  } catch {
    return reply({ ok: false, reason: "bad-request" }, 400);
  }
  if (typeof description !== "string") {
    return reply({ ok: false, reason: "bad-request" }, 400);
  }

  if (needsPaidTier(request.headers.get("x-vercel-ip-country"))) {
    return reply({ ok: false, reason: "region" }, STATUS.region);
  }

  const result = await handleIntake(visitorAddress(request), description);
  if (result.ok) return reply(result, 200);
  const headers = result.retryAfterSeconds
    ? { "Retry-After": String(result.retryAfterSeconds) }
    : undefined;
  return reply(result, STATUS[result.reason], headers);
}
