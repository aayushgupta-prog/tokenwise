import { reports, siteOrigin } from "@/lib/reports/server";
import type { SaveResponse } from "@/lib/reports/service";
import { readJson, visitorAddress } from "@/lib/server/request";

/** Ten lines of form text fit in well under this. */
const MAX_BODY_BYTES = 32_000;

const STATUS = {
  off: 503,
  invalid: 400,
  "rate-limited": 429,
  "not-found": 404,
  failed: 502,
} as const;

function reply(body: SaveResponse, status: number, headers?: HeadersInit) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function POST(request: Request) {
  const read = await readJson(request, MAX_BODY_BYTES);
  if (!read.ok) return reply({ ok: false, reason: "invalid" }, read.status);

  const result = await reports.save(
    visitorAddress(request),
    read.body,
    siteOrigin(request),
  );
  if (result.ok) return reply(result, 201);
  const headers = result.retryAfterSeconds
    ? { "Retry-After": String(result.retryAfterSeconds) }
    : undefined;
  return reply(result, STATUS[result.reason], headers);
}
