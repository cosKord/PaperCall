"use client";

import { useState } from "react";
import type { MouseEvent } from "react";

import { PiixButton } from "@/components/piixpal";
import { apiFetch } from "@/lib/api-client";
import { updateCachedBalance } from "@/lib/use-me";
import type { OnBetPlaced } from "@/lib/use-placed-bets";
import type { BetReceipt, BetSide, Topic } from "@/types/api";

const fieldClass =
  "min-h-11 w-full border-0 bg-white px-3 py-2.5 text-ink outline-none";

export function BetForm({ topic, balance, onPlaced }: {
  topic: Topic;
  balance: number;
  onPlaced: OnBetPlaced;
}) {
  const [stake, setStake] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const validStake = Number.isSafeInteger(stake) && stake >= 1 && stake <= balance;

  async function placeCall(selectedSide: BetSide, source: HTMLElement) {
    if (!validStake) return;

    setBusy(true);
    setError(null);
    try {
      const receipt = await apiFetch<BetReceipt>("/api/bets", {
        method: "POST",
        body: JSON.stringify({ topic_id: topic.id, side: selectedSide, stake }),
      });
      const buttonRect = source.getBoundingClientRect();
      updateCachedBalance(receipt.balance);
      onPlaced(topic.id, { side: selectedSide, stake }, receipt);
      window.dispatchEvent(
        new CustomEvent("papercall:bet-placed", {
          detail: buttonRect
            ? { x: buttonRect.left + buttonRect.width / 2, y: buttonRect.top }
            : null,
        }),
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not place prediction");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid justify-items-center gap-3" onSubmit={(event) => event.preventDefault()}>
      <label className="grid w-full max-w-[150px] gap-1.5 text-center text-sm font-bold">
        Stake
        <span
          className="block bg-ink p-[4px] focus-within:ring-3 focus-within:ring-violet/30"
          style={{
            clipPath:
              "polygon(6px 0, calc(100% - 6px) 0, calc(100% - 6px) 2px, 100% 2px, 100% calc(100% - 6px), calc(100% - 2px) calc(100% - 6px), calc(100% - 2px) 100%, 6px 100%, 6px calc(100% - 2px), 0 calc(100% - 2px), 0 6px, 2px 6px, 2px 2px, 6px 2px)",
          }}
        >
          <input className={fieldClass} aria-label={`Stake for ${topic.title}`} type="number" min="1" max={balance} step="1" value={stake} onChange={(event) => setStake(Number(event.target.value))} required />
        </span>
      </label>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Prediction</legend>
        <div className="flex items-center justify-center gap-2" role="group" aria-label={`Prediction for ${topic.title}`}>
          <PiixButton
            className="font-black"
            disabled={busy || !validStake}
            onClick={(event: MouseEvent<HTMLElement>) => void placeCall("hit", event.currentTarget)}
            size="md"
            tone="lime"
            type="button"
          >
            Hit
          </PiixButton>
          <PiixButton
            className="font-black"
            disabled={busy || !validStake}
            onClick={(event: MouseEvent<HTMLElement>) => void placeCall("miss", event.currentTarget)}
            size="md"
            tone="coral"
            type="button"
          >
            Miss
          </PiixButton>
        </div>
      </fieldset>
      {error && <p className="m-0 text-center text-sm font-bold text-danger" role="alert">{error}</p>}
    </form>
  );
}
