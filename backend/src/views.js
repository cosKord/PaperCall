import { balance, badRequest, marketPhase, notFound, prisma } from "./lib.js";

const LEADERBOARD_CACHE_TTL_MS = 10 * 60_000;
const OPEN_POOL_CACHE_TTL_MS = 5_000;
const leaderboardCache = new Map();
const marketPoolCache = new Map();

function leaderboardCacheKey(scope, marketId) {
  return scope === "market" ? `market:${marketId}` : "season";
}

function usernameOrEmailLocalPart(user) {
  const username = String(user.username || "").trim();
  if (username && username.toLowerCase() !== "player") return username;
  return user.email.split("@", 1)[0] || "Player";
}

export function invalidateLeaderboardCache(marketId = null) {
  leaderboardCache.delete("season");
  if (marketId !== null) leaderboardCache.delete(`market:${marketId}`);
}

export function invalidateMarketPoolCache(marketId) {
  marketPoolCache.delete(marketId);
}

export async function leaderboard(db = prisma, scope = "season", marketId = null) {
  if (!new Set(["season", "market"]).has(scope) || (scope === "market" && !marketId)) {
    throw badRequest("Choose season or market scope");
  }
  const cacheable = db === prisma;
  const cacheKey = leaderboardCacheKey(scope, marketId);
  const cached = cacheable ? leaderboardCache.get(cacheKey) : null;
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const value = (async () => {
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
      return [{ userId: user.id, name: usernameOrEmailLocalPart(user), score }];
    });
    return rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  })();

  if (cacheable) {
    leaderboardCache.set(cacheKey, {
      expiresAt: Date.now() + LEADERBOARD_CACHE_TTL_MS,
      value,
    });
    value.catch(() => {
      if (leaderboardCache.get(cacheKey)?.value === value) leaderboardCache.delete(cacheKey);
    });
  }

  return value;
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
  const topics = await db.topic.findMany({
    where: { marketId: { in: marketIds } },
    orderBy: { id: "asc" },
    select: {
      id: true, marketId: true, title: true, tier: true, outcome: true,
      bets: { where: { userId }, select: { side: true, stake: true, payout: true } },
    },
  });

  const topicsByMarket = new Map(markets.map((market) => [market.id, []]));
  for (const topic of topics) topicsByMarket.get(topic.marketId).push(topic);
  const pools = new Map();
  const now = Date.now();
  const cacheable = db === prisma;
  const missingMarkets = [];

  for (const market of markets) {
    const cached = cacheable ? marketPoolCache.get(market.id) : null;
    if (cached && cached.expiresAt > now) {
      for (const [topicId, pool] of cached.pools) pools.set(topicId, pool);
    } else {
      missingMarkets.push(market);
    }
  }

  if (missingMarkets.length) {
    const missingIds = missingMarkets.map((market) => market.id);
    const totals = await db.bet.groupBy({
      by: ["topicId", "side"],
      where: { topic: { marketId: { in: missingIds } } },
      _sum: { stake: true },
    });
    const topicMarket = new Map(topics.map((topic) => [topic.id, topic.marketId]));
    const poolsByMarket = new Map(missingIds.map((marketId) => [marketId, new Map()]));

    for (const { topicId, side, _sum } of totals) {
      const pool = pools.get(topicId) ?? { hit: 0, miss: 0 };
      pool[side] = _sum.stake ?? 0;
      pools.set(topicId, pool);
      poolsByMarket.get(topicMarket.get(topicId))?.set(topicId, pool);
    }

    if (cacheable) {
      for (const market of missingMarkets) {
        const phase = marketPhase(market);
        if (phase === "draft") continue;
        marketPoolCache.set(market.id, {
          expiresAt: phase === "open" ? now + OPEN_POOL_CACHE_TTL_MS : Number.POSITIVE_INFINITY,
          pools: poolsByMarket.get(market.id),
        });
      }
    }
  }
  return markets.map((market) => formatMarket(market, topicsByMarket.get(market.id), pools));
}

export async function publicProfileView(userId, db = prisma) {
  const user = await db.user.findFirst({
    where: { id: userId, role: "player", active: true },
    include: {
      profile: true,
      bets: {
        include: { topic: { include: { market: true } } },
      },
    },
  });
  if (!user) throw notFound("Player not found");

  const settled = user.bets.filter((bet) => bet.topic.market.status === "settled");
  const scored = settled.filter((bet) => bet.topic.outcome !== "void");
  const rankings = await leaderboard(db);

  return {
    user: {
      username: usernameOrEmailLocalPart(user),
      full_name: user.profile?.fullName || null,
      branch: user.branch,
      xp: user.xp,
    },
    score: settled.reduce((sum, bet) => sum + bet.payout - bet.stake, 0),
    rank: rankings.findIndex((row) => row.userId === user.id) + 1,
    prediction_count: user.bets.length,
    success_rate: scored.length
      ? Math.round(100 * scored.filter((bet) => bet.side === bet.topic.outcome).length / scored.length)
      : 0,
  };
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
      username: usernameOrEmailLocalPart(user),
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
