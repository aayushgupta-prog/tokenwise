/** The first address in the chain is the visitor's; the hosting platform sets it. */
export function visitorAddress(request: Request): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export type JsonBody =
  { ok: true; body: unknown } | { ok: false; status: 400 | 413 };

/** Reads a JSON body, refusing anything over `maxBytes` before or after reading. */
export async function readJson(
  request: Request,
  maxBytes: number,
): Promise<JsonBody> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) {
    return { ok: false, status: 413 };
  }
  const text = await request.text();
  if (text.length > maxBytes) return { ok: false, status: 413 };
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400 };
  }
}
