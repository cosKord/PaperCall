import { useState } from "react";
import type { BetReceipt, MyBet, Topic } from "@/types/api";

export type OnBetPlaced = (topicId: number, bet: MyBet, receipt: BetReceipt) => void;

export function usePlacedBets(initialBalance: number) {
  const [wallet, setWallet] = useState({ id: 0, balance: initialBalance });
  const [calls, setCalls] = useState<Record<number, MyBet>>({});

  const recordBet: OnBetPlaced = (topicId, bet, receipt) => {
    // Responses from separate forms can arrive out of commit order.
    setWallet((current) => receipt.id > current.id ? receipt : current);
    setCalls((current) => ({ ...current, [topicId]: bet }));
  };

  function currentTopic(topic: Topic): Topic {
    const bet = calls[topic.id];
    if (!bet || topic.my_bet) return topic;
    const pool = topic.pool ?? { hit: 0, miss: 0 };
    return { ...topic, my_bet: bet, pool: { ...pool, [bet.side]: pool[bet.side] + bet.stake } };
  }

  return { balance: wallet.balance, recordBet, currentTopic };
}
