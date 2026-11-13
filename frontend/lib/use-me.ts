"use client";

import { useEffect, useSyncExternalStore } from "react";

import { apiFetch } from "@/lib/api-client";
import type { Me } from "@/types/api";

type MeSnapshot = {
  user: Me | null;
  loading: boolean;
  error: unknown | null;
};

const initial: MeSnapshot = { user: null, loading: true, error: null };
const ME_CACHE_TTL_MS = 5 * 60_000;
const ME_BACKGROUND_REFRESH_INTERVAL_MS = 45_000;
let snapshot = initial;
let inFlight: Promise<Me> | null = null;
let lastFetchedAt = 0;
let lastRefreshStartedAt = 0;
let cacheGeneration = 0;
let refreshListenersAttached = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(next: MeSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function isFresh() {
  return Boolean(snapshot.user) && Date.now() - lastFetchedAt < ME_CACHE_TTL_MS;
}

export function loadMe(force = false, preserveCachedUser = false) {
  if (!force && isFresh()) return Promise.resolve(snapshot.user as Me);
  if (inFlight) return inFlight;

  const generation = cacheGeneration;
  const previousUser = snapshot.user;
  lastRefreshStartedAt = Date.now();
  if (!previousUser) publish({ ...snapshot, loading: true, error: null });
  const request = apiFetch<Me>("/api/me")
    .then((user) => {
      if (generation === cacheGeneration) {
        lastFetchedAt = Date.now();
        publish({ user, loading: false, error: null });
      }
      return user;
    })
    .catch((error: unknown) => {
      if (generation === cacheGeneration) {
        if (preserveCachedUser && previousUser) {
          publish({ user: previousUser, loading: false, error: null });
        } else {
          publish({ user: null, loading: false, error });
        }
      }
      throw error;
    })
    .finally(() => {
      if (inFlight === request) inFlight = null;
    });
  inFlight = request;
  return request;
}

export function updateCachedMe(update: (user: Me) => Me) {
  if (!snapshot.user) return;
  lastFetchedAt = Date.now();
  publish({ user: update(snapshot.user), loading: false, error: null });
}

export function updateCachedBalance(balance: number) {
  updateCachedMe((user) => ({ ...user, balance }));
}

export function clearMeCache() {
  cacheGeneration += 1;
  inFlight = null;
  lastFetchedAt = 0;
  lastRefreshStartedAt = 0;
  publish(initial);
}

function refreshInBackground() {
  if (!snapshot.user || inFlight || document.visibilityState === "hidden") return;
  if (Date.now() - lastRefreshStartedAt < ME_BACKGROUND_REFRESH_INTERVAL_MS) return;
  void loadMe(true, true).catch(() => undefined);
}

function attachRefreshListeners() {
  if (refreshListenersAttached || typeof window === "undefined") return;
  refreshListenersAttached = true;
  window.addEventListener("focus", refreshInBackground);
  document.addEventListener("visibilitychange", refreshInBackground);
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => initial;

export function useMe() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    attachRefreshListeners();
    if (!state.user && !inFlight && !state.error) void loadMe().catch(() => undefined);
  }, [state.error, state.user]);

  useEffect(() => {
    if (!state.user) return;
    const remaining = Math.max(0, ME_CACHE_TTL_MS - (Date.now() - lastFetchedAt));
    const timer = window.setTimeout(() => {
      void loadMe(false, true).catch(() => undefined);
    }, remaining + 50);
    return () => window.clearTimeout(timer);
  }, [state.user]);

  return { ...state, refresh: () => loadMe(true) };
}
