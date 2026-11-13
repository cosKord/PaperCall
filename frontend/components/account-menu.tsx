"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { clearMeCache } from "@/lib/use-me";
import { PiixButton } from "@/components/piixpal";
import { RankIcon, rankName } from "@/components/rank-icons";
import { minecraftBold } from "@/lib/fonts";

export function AccountMenu({ username, xp = 0 }: { username: string; xp?: number }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const level = Math.min(Math.floor(xp / 100), 4);
  const progress = level === 4 ? 100 : xp % 100;

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      clearMeCache();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        className="grid size-11 place-items-center overflow-hidden border-2 border-ink bg-[#c8baff] font-black text-ink shadow-[3px_3px_0_#111] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet max-sm:size-[42px]"
        onClick={() => setOpen((value) => !value)}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open account menu"
      >
        {username.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(19rem,calc(100vw-24px))] border-2 border-ink bg-surface p-3 text-ink shadow-[3px_3px_0_#111]" role="menu" aria-label="Account menu">
          <p className={`${minecraftBold.className} mb-2 mt-0 truncate text-xl`}>@{username}</p>
          <p className="mb-3 mt-0 flex items-center font-bold">
            <span className={`${minecraftBold.className} rank-badge inline-flex items-center gap-1.5 px-2 py-1 text-sm text-[#4e3c9a]`}><RankIcon level={level} className="size-6 p-1" /><span>{rankName(level)}</span></span>
          </p>
          <div className="opacity-90" role="progressbar" aria-label="Progress to next level" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `<piix-progress value="${progress}"></piix-progress>` }} />
          <p className="mb-3 mt-1 text-center font-mono text-xs font-bold text-ink-soft">
            {level === 0 ? "Start grinding boy" : level === 4 ? "Top level reached" : `${100 - progress} XP to ${rankName(level + 1)}`}
          </p>
          <div className="flex items-center justify-center gap-4 border-t-2 border-ink pt-3">
            <PiixButton className={`${minecraftBold.className} text-sm`} onClick={() => { setOpen(false); router.push("/profile"); }} role="menuitem" size="sm" tone="paper" type="button">Profile</PiixButton>
            <PiixButton className={`${minecraftBold.className} text-sm`} onClick={() => void signOut()} disabled={signingOut} role="menuitem" size="sm" tone="coral" type="button">{signingOut ? "Signing out…" : "Sign out"}</PiixButton>
          </div>
        </div>
      )}
    </div>
  );
}
