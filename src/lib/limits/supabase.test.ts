import { afterEach, describe, expect, it, vi } from "vitest";
import { SupabaseLimitStore } from "./supabase";

const URL = "https://example-project.supabase.co/";
const KEY = "sb_secret_test_value_not_real";

function respond(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async () =>
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function sent(fetchMock: ReturnType<typeof respond>) {
  const [url, init] = fetchMock.mock.calls[0] as unknown as [
    string,
    RequestInit,
  ];
  return { url, init, body: JSON.parse(String(init.body ?? "null")) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SupabaseLimitStore", () => {
  const store = new SupabaseLimitStore(URL, KEY);

  it("asks the database to decide a request and passes on its answer", async () => {
    const fetchMock = respond(200, [
      { allowed: false, retry_after_seconds: 42 },
    ]);
    expect(await store.take("lead:abc", { perMinute: 3, perDay: 10 })).toEqual({
      ok: false,
      retryAfterSeconds: 42,
    });
    const { url, init, body } = sent(fetchMock);
    expect(url).toBe(
      "https://example-project.supabase.co/rest/v1/rpc/take_rate_limit",
    );
    expect(init.method).toBe("POST");
    expect(body).toEqual({
      p_key: "lead:abc",
      p_per_minute: 3,
      p_per_day: 10,
      p_count_refused: false,
    });
  });

  it("reserves and settles spend through the database", async () => {
    let fetchMock = respond(200, true);
    expect(await store.reserveSpend("2026-12-19", 0.12, 4.5)).toBe(true);
    expect(sent(fetchMock).body).toEqual({
      p_day: "2026-12-19",
      p_amount: 0.12,
      p_cap: 4.5,
    });
    fetchMock = respond(200, false);
    expect(await store.reserveSpend("2026-12-19", 0.12, 4.5)).toBe(false);
    fetchMock = respond(204, undefined);
    await store.settleSpend("2026-12-19", 0.12, 0.01);
    expect(sent(fetchMock).url).toContain("/rpc/settle_llm_spend");
  });

  it("reads the day's spend, and zero for a day with none", async () => {
    respond(200, [{ spent_usd: "1.25" }]);
    expect(await store.spent("2026-12-19")).toBe(1.25);
    respond(200, []);
    expect(await store.spent("2026-12-20")).toBe(0);
  });

  it.each([401, 404, 500, 503])(
    "throws on a %i answer, without the key in the message",
    async (status) => {
      respond(status, { message: "nope" });
      const error = await store
        .take("lead:abc", { perMinute: 3, perDay: 10 })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).toContain(String(status));
      expect(String(error)).not.toContain(KEY);
    },
  );

  it("throws on an answer it does not recognise, rather than allowing", async () => {
    respond(200, []);
    await expect(
      store.take("lead:abc", { perMinute: 3, perDay: 10 }),
    ).rejects.toThrow();
    respond(200, "yes");
    await expect(store.reserveSpend("2026-12-19", 0.1, 4.5)).rejects.toThrow();
  });
});
