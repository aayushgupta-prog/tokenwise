import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.join(process.cwd(), "src");
const SECRETS = ["SUPABASE_SECRET_KEY", "ANTHROPIC_API_KEY", "RESEND_API_KEY"];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) return sources(file);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [file] : [];
  });
}

const files = sources(SRC).map((file) => ({
  file: path.relative(process.cwd(), file),
  text: readFileSync(file, "utf8"),
}));

describe("secrets stay on the server", () => {
  it("reads secret keys only in modules marked server-only", () => {
    const readers = files.filter(({ text }) =>
      SECRETS.some(
        (name) =>
          text.includes(`process.env.${name}`) ||
          new RegExp(`\\b${name}\\b[^\\n]*=\\s*process\\.env`).test(text) ||
          new RegExp(
            `\\{[^}]*\\b${name}\\b[^}]*\\}\\s*=\\s*process\\.env`,
          ).test(text),
      ),
    );
    expect(readers.map((r) => r.file).sort()).toEqual([
      "src/lib/intake/server.ts",
      "src/lib/limits/server.ts",
      "src/lib/reports/server.ts",
    ]);
    for (const { file, text } of readers) {
      expect(text.startsWith('import "server-only";'), file).toBe(true);
    }
  });

  it("exposes nothing to the browser through NEXT_PUBLIC_ variables", () => {
    for (const { file, text } of files) {
      expect(text.includes("NEXT_PUBLIC_"), file).toBe(false);
    }
  });

  it("keeps secret values out of the source", () => {
    for (const { file, text } of files) {
      expect(
        /sb_secret_[A-Za-z0-9_-]{8,}|sk-ant-[A-Za-z0-9_-]{8,}|re_[A-Za-z0-9]{16,}/.test(
          text,
        ),
        file,
      ).toBe(false);
    }
  });

  it("never imports a server-only module from a client component", () => {
    const clients = files.filter(({ text }) =>
      /^["']use client["']/m.test(text),
    );
    expect(clients.length).toBeGreaterThan(0);
    for (const { file, text } of clients) {
      expect(
        /from "@\/lib\/(limits|reports|intake)\/server"|from "\.\/server"/.test(
          text,
        ),
        file,
      ).toBe(false);
    }
  });
});
