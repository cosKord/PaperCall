"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";

import { ApiError } from "@/lib/api-client";
import { useMe } from "@/lib/use-me";
import type { Me } from "@/types/api";

export function AuthGuard({ children }: { children: (user: Me) => ReactNode }) {
  const router = useRouter();
  const { user, loading, error, refresh } = useMe();

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) router.replace("/login");
  }, [error, router]);

  if (loading)
    return (
      <p
        className="grid min-h-screen place-items-center p-6 text-center font-bold text-ink-soft"
        role="status"
      >
        Checking your session…
      </p>
    );
  if (error && !(error instanceof ApiError && error.status === 401))
    return (
      <div
        className="grid min-h-screen place-items-center p-6 text-center"
        role="alert"
      >
        <div className="max-w-md border-2 border-ink bg-surface p-6 shadow-[5px_5px_0_#111]">
          <p className="mb-4 font-bold text-danger">{error instanceof Error ? error.message : "Could not load your account"}</p>
          <button
            className="min-h-11 border-2 border-ink bg-acid px-4 py-2.5 font-bold text-ink shadow-[3px_3px_0_#111]"
            onClick={() => {
              void refresh().catch(() => undefined);
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  if (!user)
    return (
      <p
        className="grid min-h-screen place-items-center p-6 text-center font-bold text-ink-soft"
        role="status"
      >
        Taking you to login…
      </p>
    );
  return <>{children(user)}</>;
}
