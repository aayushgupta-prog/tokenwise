"use client";

import { useCallback, useSyncExternalStore } from "react";
import { restoreDraft, type WorkloadDraft } from "@/lib/workload/draft";

const STORAGE_KEY = "tokenwise.workload.v1";
const listeners = new Set<() => void>();

/** Used when the browser refuses storage, such as in some private windows. */
let fallback: string | null = null;
let cached: { raw: string | null; draft: WorkloadDraft } | null = null;

function read(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return fallback;
  }
}

function write(raw: string) {
  fallback = raw;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Storage is full or blocked. The draft lives in memory until the tab closes.
  }
}

function getSnapshot(): WorkloadDraft {
  const raw = read();
  if (cached?.raw !== raw) cached = { raw, draft: restoreDraft(raw) };
  return cached.draft;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keeps two open tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The visitor's workload, saved in this browser on every change so it survives
 * a reload. Null during server rendering, where there is no saved draft to read.
 */
export function useStoredDraft() {
  const draft = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const save = useCallback(
    (update: (current: WorkloadDraft) => WorkloadDraft) => {
      write(JSON.stringify(update(getSnapshot())));
      for (const listener of listeners) listener();
    },
    [],
  );

  return [draft, save] as const;
}
