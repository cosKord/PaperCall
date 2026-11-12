import { balance, badRequest, forbidden, marketPhase, prisma } from "./lib.js";

export async function leaderboard(db = prisma, scope = "season", marketId = null) {
  if (!new Set(["season", "market"]).has(scope) || (scope === "market" && !marketId)) {
    throw badRequest("Choose season or market scope");
  }
  const [users, scores] = await Promise.all([
    db.user.findMany({
      where: { role: "player", active: true },
      select: { id: true, email: true, username: true },
    }),
    db.bet.groupBy({
      by: ["userId"],
      where: {
        topic: {
          market: {
            status: "settled",
            ...(scope === "market" ? { id: marketId } : {}),
          },
        },
      },
      _sum: { payout: true, stake: true },
    }),
  ]);
  const scoreByUser = new Map(
    scores.map(({ userId, _sum }) => [
      userId,
      (_sum.payout ?? 0) - (_sum.stake ?? 0),
    ]),
  );
  const rows = users.flatMap((user) => {
    const score = scoreByUser.get(user.id);
    if (score === undefined) return [];
    const at = user.email.indexOf("@");
    const fallbackName = at > 0 ? `${user.email[0]}•••${user.email.slice(at)}` : "Player";
    return [{ userId: user.id, name: user.username || fallbackName, score }];
  });
  return rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

export async function marketView(user, marketId, db = prisma) {
  const market = await db.market.findUnique({ where: { id: marketId } });
  if (!market) throw badRequest("Market not found");
  if (user.role !== "admin" && (market.status === "draft" || market.legacy)) throw forbidden("Market unavailable");
  const [detail] = await marketViews(user.id, [market], db);
  return detail;
}

function formatMarket(market, topics, pools) {
  const result = {
    id: market.id,
    subject: market.subject,
    exam_type: market.examType,
    starts_at: market.startsAt.toISOString(),
    ends_at: market.endsAt?.toISOString() || null,
    lockout_at: market.lockoutAt.toISOString(),
    status: marketPhase(market),
    legacy: market.legacy,
    topics: [],
  };
  if (market.status === "settled") result.paper_available = Boolean(market.paperPath);
  for (const topic of topics) {
    const item = { id: topic.id, title: topic.title, tier: topic.tier, pool: pools.get(topic.id) ?? { hit: 0, miss: 0 } };
    const [own] = topic.bets;
    if (own) {
      item.my_bet = { side: own.side, stake: own.stake };
      if (market.status === "settled") Object.assign(item.my_bet, { payout: own.payout, net: own.payout - own.stake });
    }
    if (market.status === "settled") item.outcome = topic.outcome;
    result.topics.push(item);
  }
  return result;
}

export async function marketViews(userId, markets, db = prisma) {
  if (!markets.length) return [];
  const marketIds = markets.map((market) => market.id);
  const [topics, totals] = await db.$transaction([
    db.topic.findMany({
      where: { marketId: { in: marketIds } },
      orderBy: { id: "asc" },
      select: {
        id: true, marketId: true, title: true, tier: true, outcome: true,
        bets: { where: { userId }, select: { side: true, stake: true, payout: true } },
      },
    }),
    db.bet.groupBy({
      by: ["topicId", "side"],
      where: { topic: { marketId: { in: marketIds } } },
      _sum: { stake: true },
    }),
  ], { isolationLevel: "RepeatableRead" });

  const topicsByMarket = new Map(markets.map((market) => [market.id, []]));
  for (const topic of topics) topicsByMarket.get(topic.marketId).push(topic);
  const pools = new Map();
  for (const { topicId, side, _sum } of totals) {
    const pool = pools.get(topicId) ?? { hit: 0, miss: 0 };
    pool[side] = _sum.stake;
    pools.set(topicId, pool);
  }
  return markets.map((market) => formatMarket(market, topicsByMarket.get(market.id), pools));
}

export async function profileView(userId, db = prisma) {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      bets: { orderBy: { id: "desc" }, include: { topic: { include: { market: true } } } },
    },
  });
  if (!user) throw badRequest("User not found");
  const settled = user.bets.filter((bet) => bet.topic.market.status === "settled");
  const active = user.bets.filter((bet) => bet.topic.market.status !== "settled");
  const scored = settled.filter((bet) => bet.topic.outcome !== "void");
  const rankings = await leaderboard(db);
  const rank = rankings.findIndex((row) => row.userId === user.id) + 1;
  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username || user.email.split("@", 1)[0],
      full_name: user.profile?.fullName || null,
      academic_year: user.profile?.academicYear || null,
      branch: user.branch,
      balance: await balance(db, user.id),
      xp: user.xp,
    },
    score: settled.reduce((sum, bet) => sum + bet.payout - bet.stake, 0),
    rank,
    prediction_count: user.bets.length,
    subject_count: new Set(user.bets.map((bet) => bet.topic.marketId)).size,
    success_rate: scored.length ? Math.round(100 * scored.filter((bet) => bet.side === bet.topic.outcome).length / scored.length) : 0,
    active_bets: active.map((bet) => ({
      market_id: bet.topic.marketId, subject: bet.topic.market.subject, exam_type: bet.topic.market.examType, topic_id: bet.topicId,
      topic: bet.topic.title, side: bet.side, stake: bet.stake,
    })),
    settled_bets: settled.map((bet) => ({
      market_id: bet.topic.marketId, subject: bet.topic.market.subject, exam_type: bet.topic.market.examType, topic_id: bet.topicId,
      topic: bet.topic.title, side: bet.side, stake: bet.stake, payout: bet.payout,
      net: bet.payout - bet.stake, outcome: bet.topic.outcome,
      settled_at: bet.topic.market.settledAt?.toISOString() || null,
    })),
  };
}
