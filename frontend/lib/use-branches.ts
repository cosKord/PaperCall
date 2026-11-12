"use client";

import { useEffect, useSyncExternalStore } from "react";
import { apiFetch } from "@/lib/api-client";

const initial = { branches: [] as string[], loaded: false, error: null as string | null };
let snapshot = initial;
let expiresAt = 0;
let inFlight: Promise<void> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function publish(next: typeof initial) {
  snapshot = next;
  for (const listener of listeners) listener();
}

// A refresh after an admin mutation supersedes any read started before it.
function refresh() {
  const request = apiFetch<string[]>("/api/branches")
    .then((branches) => {
      if (request !== inFlight) return;
      expiresAt = Date.now() + 60_000;
      publish({ branches, loaded: true, error: null });
    })
    .catch((error: unknown) => {
      if (request !== inFlight) return;
      expiresAt = 0;
      publish({ ...snapshot, loaded: true, error: error instanceof Error ? error.message : "Could not load rooms." });
    })
    .finally(() => {
      if (request === inFlight) inFlight = undefined;
    });
  inFlight = request;
  return request;
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => initial;

export function useBranches() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    if (!inFlight && Date.now() >= expiresAt) void refresh();
  }, []);
  return { ...state, refresh };
}
