"use client";

import { useState } from "react";

import { BetForm } from "@/components/bet-form";
import { Check, Lock } from "@/components/icons";
import { MarketSchedule } from "@/components/market-schedule";
import { PayoutEstimate } from "@/components/payout-estimate";
import { PiixButton, PiixSprite } from "@/components/piixpal";
import { PoolDistribution } from "@/components/pool-distribution";
import type { OnBetPlaced } from "@/lib/use-placed-bets";
import type { MarketDetail } from "@/types/api";

export function PlayerSubject({
  market,
  balance,
  onPlaced,
}: {
  market: MarketDetail;
  balance: number;
  onPlaced: OnBetPlaced;
}) {
  const [expanded, setExpanded] = useState(market.status === "open");
  const contentId = `player-subject-${market.id}`;

  return (
    <article className="pixel-subject-card overflow-hidden border-2 border-ink bg-[#f1dfa5]">
      <header className={`flex items-start justify-between gap-5 border-b-2 bg-[#f5d76e] px-6 py-5 transition-colors duration-200 ${expanded ? "border-ink" : "border-transparent"}`}>
        <div>
          <h2 className="m-0 text-2xl font-black tracking-tight">
            {market.subject}
          </h2>
          <p className="mb-0 text-sm font-bold text-ink-soft">
            {market.exam_type} · {market.status}
          </p>
          <MarketSchedule startsAt={market.starts_at} endsAt={market.ends_at} />
          {market.status === "settled" && market.paper_available ? (
            <a
              className="mt-3 inline-flex font-bold text-violet underline underline-offset-4"
              href={`/api/markets/${market.id}/paper`}
            >
              Download question paper
            </a>
          ) : null}
        </div>
        <button
          className="min-h-10 shrink-0 border-2 border-ink bg-paper px-3 py-2 font-mono text-xs font-black uppercase shadow-[3px_3px_0_#111]"
          type="button"
          aria-controls={contentId}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? "Collapse" : "Expand"}
        </button>
      </header>

      <div
        aria-hidden={!expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        inert={!expanded}
      >
        <div className="min-h-0 overflow-hidden">
          <div className={`p-4 transition-transform duration-300 ease-out sm:p-6 ${expanded ? "translate-y-0" : "-translate-y-2"}`} id={contentId}>
        <div className="grid gap-3">
          {market.topics.map((topic) => {
            const isSettled = market.status === "settled";
            const finalReturn = topic.my_bet?.payout ?? 0;
            const resultNet = topic.my_bet
              ? (topic.my_bet.net ?? finalReturn - topic.my_bet.stake)
              : 0;
            const resultLabel = topic.my_bet
              ? resultNet > 0
                ? "Won"
                : resultNet < 0
                  ? "Lost"
                  : "Even"
              : topic.outcome?.toUpperCase();
            const resultAccent = !isSettled
              ? ""
              : topic.my_bet
                ? resultNet > 0
                  ? "border-l-[8px] border-l-[#287fc1]"
                  : resultNet < 0
                    ? "border-l-[8px] border-l-[#e67e22]"
                    : "border-l-[8px] border-l-[#8c8a83]"
                : topic.outcome === "hit"
                  ? "border-l-[8px] border-l-[#65a30d]"
                  : topic.outcome === "miss"
                    ? "border-l-[8px] border-l-[#ef7458]"
                    : "border-l-[8px] border-l-[#8c8a83]";

            return (
              <div
                className={`relative grid gap-4 border-2 border-ink bg-[#fffdf1] p-4 shadow-[3px_3px_0_#111] ${resultAccent}`}
                key={topic.id}
              >
                {isSettled && resultLabel ? (
                  <div className="absolute right-3 top-1 z-20 flex items-center gap-[10px]">
                    {topic.my_bet && resultNet !== 0 && topic.outcome === "hit" ? (
                      <span className="grid size-16 place-items-center">
                        <PiixSprite name="star" size={64} />
                      </span>
                    ) : topic.my_bet && resultNet !== 0 && topic.outcome === "miss" ? (
                      <span className="grid size-16 place-items-center">
                        <PiixSprite name="cloud" size={64} />
                      </span>
                    ) : null}
                    <span
                      className={`-rotate-3 border-2 border-ink px-3 py-1 font-mono text-sm font-black uppercase tracking-wide shadow-[2px_2px_0_#111] ${
                        topic.my_bet
                          ? resultNet > 0
                            ? "bg-[#6fb7ff]"
                            : resultNet < 0
                              ? "bg-[#ffb35c]"
                              : "bg-[#dedbd2]"
                          : topic.outcome === "hit"
                            ? "bg-acid"
                            : topic.outcome === "miss"
                              ? "bg-[#ffb3a7]"
                              : "bg-[#dedbd2]"
                      }`}
                    >
                      {resultLabel}
                    </span>
                  </div>
                ) : null}

                <div
                  className={`${
                    topic.tier === "high"
                      ? "-mx-4 -mt-4 border-b-2 border-ink bg-[#e7e0ff] px-4 py-3"
                      : ""
                  } ${isSettled ? "pr-44" : ""}`}
                >
                  <span className="mb-2 inline-flex border border-ink bg-white px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wide text-ink">
                    {topic.tier === "high" ? "Specific question" : "Topic"}
                  </span>
                  <h3 className="m-0 text-xl font-black leading-tight">
                    {topic.title}
                  </h3>
                </div>

                <PoolDistribution
                  pool={topic.pool}
                  isLive={market.status === "open"}
                  showPoints={false}
                />

                {topic.my_bet ? (
                  <div className="grid gap-2">
                    <p className="m-0 flex items-center justify-self-center gap-2 text-center text-base font-bold">
                      <Check />
                      <span>Your call:</span>
                      <strong>
                        {topic.my_bet.side === "hit" ? "Hit" : "Miss"}
                      </strong>
                    </p>
                    {market.status !== "settled" ? (
                      <PayoutEstimate
                        pool={topic.pool}
                        side={topic.my_bet.side}
                        stake={topic.my_bet.stake}
                        stakeAlreadyInPool
                        isLive={market.status === "open"}
                      />
                    ) : null}
                  </div>
                ) : market.status === "open" ? (
                  <BetForm topic={topic} balance={balance} onPlaced={onPlaced} />
                ) : (
                  <PiixButton
                    className="justify-self-start"
                    disabled
                    size="sm"
                    tone="coral"
                    type="button"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black uppercase">
                      <Lock className="size-3.5" /> Calls closed
                    </span>
                  </PiixButton>
                )}
              </div>
            );
          })}
        </div>
          </div>
        </div>
      </div>
    </article>
  );
}
