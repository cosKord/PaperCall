"use client";

import { useEffect, useState } from "react";
import { Close } from "@/components/icons";
import { PiixSprite } from "@/components/piixpal";
import { RankIcon, rankName } from "@/components/rank-icons";

import { apiFetch } from "@/lib/api-client";
import { profileSceneMarkup } from "@/lib/profile-scene";
import type { LeaderboardRow, PublicProfileResponse } from "@/types/api";

const LEADERBOARD_CACHE_TTL_MS = 10 * 60_000;
let cachedLeaderboard: { expiresAt: number; rows: LeaderboardRow[] } | null = null;
let leaderboardRequest: Promise<LeaderboardRow[]> | null = null;

export function invalidateLeaderboardClientCache() {
  cachedLeaderboard = null;
}

function loadLeaderboard() {
  if (cachedLeaderboard && cachedLeaderboard.expiresAt > Date.now()) {
    return Promise.resolve(cachedLeaderboard.rows);
  }
  if (leaderboardRequest) return leaderboardRequest;

  leaderboardRequest = apiFetch<LeaderboardRow[]>("/api/leaderboard?scope=season")
    .then((rows) => {
      cachedLeaderboard = {
        expiresAt: Date.now() + LEADERBOARD_CACHE_TTL_MS,
        rows,
      };
      return rows;
    })
    .finally(() => {
      leaderboardRequest = null;
    });
  return leaderboardRequest;
}

function formatScore(score: number) {
  return `${score > 0 ? "+" : ""}${score.toLocaleString()} pts`;
}

function profileRankTheme(rank?: number) {
  if (rank === 1) return "profile-drawer--gold";
  if (rank === 2) return "profile-drawer--silver";
  if (rank === 3) return "profile-drawer--bronze";
  return "profile-drawer--default";
}

function profileRankGlowPalette(rank: number) {
  if (rank === 1) return "fire";
  if (rank === 2) return "mono";
  return "#28150f,#81442c,#d8955b,#f4c98b";
}

export function LeaderboardPanel() {
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<LeaderboardRow | null>(null);
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profileLevel = profile ? Math.min(Math.floor(profile.user.xp / 100), 4) : 0;

  useEffect(() => {
    let current = true;
    loadLeaderboard()
      .then((result) => {
        if (current) setRows(result);
      })
      .catch((requestError) => {
        if (!current) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load leaderboard",
        );
      });

    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selected]);

  async function openProfile(row: LeaderboardRow) {
    setSelected(row);
    setProfile(null);
    setProfileError(null);
    try {
      setProfile(
        await apiFetch<PublicProfileResponse>(`/api/users/${row.user_id}/profile`),
      );
    } catch (requestError) {
      setProfileError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load this profile",
      );
    }
  }

  return (
    <>
      <aside className="relative sticky top-5 w-full min-w-0 overflow-visible border-2 border-ink bg-surface shadow-[6px_6px_0_#111] max-[1100px]:static">
      <PiixSprite
        name="loaf"
        size={132}
        render="pixel"
        still
        className="pointer-events-none absolute -top-[80px] right-[5%] z-10"
        aria-hidden="true"
      />
      <header className="border-b-2 border-ink bg-[#b9a0ff] px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-black uppercase tracking-tight">Leaderboard</h2>
          <span className="border-2 border-ink bg-white px-2 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wide text-ink">
            All time
          </span>
        </div>
        <p className="mb-0 mt-1 font-mono text-xs text-ink-soft">
          Net points from settled calls
        </p>
      </header>

      {error ? (
        <p className="m-0 p-5 text-sm font-bold text-danger" role="alert">
          {error}
        </p>
      ) : rows === null ? (
        <p className="m-0 p-5 text-sm text-ink-soft" role="status">
          Loading standings…
        </p>
      ) : rows.length === 0 ? (
        <p className="m-0 p-5 text-sm text-ink-soft">
          Standings will appear after the first settled call.
        </p>
      ) : (
        <ol
          className="m-0 max-h-[min(68vh,640px)] list-none divide-y-2 divide-ink overflow-y-auto p-0"
          aria-label="Player rankings"
        >
          {rows.map((row, index) => (
            <li
              key={row.user_id}
            >
              <button
                className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-[#eee8ff] focus-visible:z-10 focus-visible:bg-[#eee8ff] ${row.is_you ? "bg-acid/50" : "bg-white"}`}
                onClick={() => void openProfile(row)}
                type="button"
                aria-label={`View ${row.name}'s profile`}
              >
                <span className="border-2 border-ink bg-paper px-1.5 py-1 font-mono text-xs font-bold tabular-nums text-ink">
                  #{index + 1}
                </span>
                <span className="min-w-0 break-words text-sm font-extrabold">
                  {row.name}
                  {row.is_you && (
                    <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-violet">
                      You
                    </span>
                  )}
                </span>
                <strong
                  className={`whitespace-nowrap text-right text-sm tabular-nums ${row.score < 0 ? "text-danger" : "text-ink"}`}
                >
                  {formatScore(row.score)}
                </strong>
              </button>
            </li>
          ))}
        </ol>
      )}
      </aside>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            aria-label="Close profile panel"
            className="absolute inset-0 cursor-default bg-night/50"
            onClick={() => setSelected(null)}
            type="button"
          />
          <aside
            aria-label={`${selected.name}'s profile`}
            aria-modal="true"
            className={`profile-drawer relative h-full w-full max-w-[480px] overflow-hidden rounded-l-xl border-l-2 border-ink bg-[#fffdf1] text-ink shadow-[-6px_0_0_#111] ${profileRankTheme(profile?.rank)}`}
            role="dialog"
            tabIndex={-1}
          >
            <div aria-hidden="true" className="profile-drawer-art" />
            {profile ? (
              <div
                aria-hidden="true"
                className="profile-rank-scene"
                dangerouslySetInnerHTML={{
                  __html: profileSceneMarkup(profile.rank),
                }}
              />
            ) : null}
            <button
              aria-label="Close profile"
              className="absolute right-4 top-6 z-30 grid size-10 place-items-center border-2 border-ink bg-paper shadow-[2px_2px_0_#111]"
              onClick={() => setSelected(null)}
              type="button"
            >
              <Close />
            </button>

            <div className="profile-drawer-content relative z-10 h-full overflow-y-auto p-6 sm:p-8">
              {profileError ? (
                <p className="mr-12 font-bold text-danger" role="alert">
                  {profileError}
                </p>
              ) : !profile ? (
                <p className="m-0 font-bold text-ink-soft" role="status">
                  Loading profile…
                </p>
              ) : (
                <>
                <header className="mb-6 mt-4 flex items-center gap-4 border-b-2 border-ink pb-5 pr-12">
                  <div className="profile-avatar relative grid size-16 shrink-0 place-items-center border-[3px] border-ink bg-[#c8baff] text-2xl font-black uppercase shadow-[4px_4px_0_#111]">
                    {(profile.user.full_name || profile.user.username).charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="mb-0 mt-0 break-words text-4xl font-black leading-none">
                      {profile.user.full_name || profile.user.username}
                    </h2>
                    {profile.user.full_name &&
                    profile.user.full_name.trim().toLowerCase() !==
                      profile.user.username.trim().toLowerCase() ? (
                      <p className="mb-0 mt-1 font-bold text-ink-soft">
                        @{profile.user.username}
                      </p>
                    ) : null}
                  </div>
                </header>

                <div className="mb-4 grid gap-2.5 text-base">
                  <div className="profile-meta-strip flex flex-wrap items-center gap-2">
                    <strong className="font-black">Name:</strong>
                    <span className="font-semibold">{profile.user.full_name || profile.user.username}</span>
                  </div>
                  <div className="profile-meta-strip flex flex-wrap items-center gap-2">
                    <strong className="font-black">Branch:</strong>
                    <span className="rank-badge inline-flex items-center px-3 py-1.5 font-mono text-sm font-black uppercase tracking-wide text-[#4e3c9a]">
                      {profile.user.branch || "No branch"}
                    </span>
                  </div>
                  <div className="profile-meta-strip flex flex-wrap items-center gap-2">
                    <strong className="font-black">Rank:</strong>
                    <span className="rank-badge inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-black text-[#4e3c9a]">
                      <RankIcon level={profileLevel} className="size-6 p-0.5" />
                      {rankName(profileLevel)}
                    </span>
                  </div>
                </div>

                {profile.rank >= 1 && profile.rank <= 3 ? (
                  <div
                    className="profile-rank-glow mb-4"
                    dangerouslySetInnerHTML={{
                      __html: `<piix-glow-card look="chrome" palette="${profileRankGlowPalette(profile.rank)}"><h3>#${profile.rank}</h3></piix-glow-card>`,
                    }}
                  />
                ) : (
                  <div className="mb-4 border-2 border-ink bg-[#e7e0ff] p-4 shadow-[3px_3px_0_#111]">
                    <strong className="block text-5xl leading-none">
                      {profile.rank > 0 ? `#${profile.rank}` : "—"}
                    </strong>
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-3">
                  <div
                    className={`col-span-2 border-2 border-ink p-4 shadow-[3px_3px_0_#111] ${
                      profile.score > 0
                        ? "bg-[#e4f6d0]"
                        : profile.score < 0
                          ? "bg-[#ffd5cc]"
                          : "bg-[#e3e1da]"
                    }`}
                  >
                    <dt className="font-mono text-[10px] font-black uppercase text-ink-soft">
                      Net score
                    </dt>
                    <dd
                      className={`m-0 mt-1 text-2xl font-black ${
                        profile.score > 0
                          ? "text-success"
                          : profile.score < 0
                            ? "text-danger"
                            : "text-ink-soft"
                      }`}
                    >
                      {formatScore(profile.score)}
                    </dd>
                  </div>

                  <div className="col-span-2 border-2 border-ink bg-[#fff1b8] p-4 shadow-[3px_3px_0_#111]">
                    <dt className="font-mono text-[10px] font-black uppercase text-ink-soft">
                      Success rate
                    </dt>
                    <dd className="m-0 mt-1 text-2xl font-black">
                      {profile.success_rate}%
                    </dd>
                    <div
                      aria-label={`${profile.success_rate}% successful calls`}
                      className="mt-3 h-3 overflow-hidden border-2 border-ink bg-[#d9543f]"
                      role="img"
                    >
                      <div
                        className="h-full bg-[#287fc1]"
                        style={{ width: `${profile.success_rate}%` }}
                      />
                    </div>
                  </div>

                  {[
                    ["Calls", profile.prediction_count.toLocaleString(), "bg-[#eee8ff]"],
                    ["XP", profile.user.xp.toLocaleString(), "bg-[#e8f7c9]"],
                  ].map(([label, value, tone]) => (
                    <div
                      className={`border-2 border-ink p-3 shadow-[3px_3px_0_#111] ${tone}`}
                      key={label}
                    >
                      <dt className="font-mono text-[10px] font-black uppercase text-ink-soft">
                        {label}
                      </dt>
                      <dd className="m-0 mt-1 text-lg font-black">{value}</dd>
                    </div>
                  ))}
                </dl>
                </>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
