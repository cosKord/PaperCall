import { badRequest, notFound, prisma } from "./lib.js";

export function normalizeBranch(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function validateBranchName(value) {
  const name = normalizeBranch(value);
  if (!/^[A-Z0-9][A-Z0-9 _-]{1,39}$/.test(name)) {
    throw badRequest("Room name must be 2–40 letters, numbers, spaces, hyphens or underscores");
  }
  return name;
}

export async function createBranch(adminId, rawName) {
  const name = validateBranchName(rawName);
  await prisma.$transaction(async (tx) => {
    await tx.branch.create({ data: { name } });
    await tx.auditLog.create({
      data: { actorId: adminId, action: "create_branch", detail: { branch: name } },
    });
  });
  return name;
}

export async function renameBranch(adminId, rawCurrentName, rawNextName) {
  const currentName = normalizeBranch(rawCurrentName);
  const nextName = validateBranchName(rawNextName);
  if (currentName === nextName) return nextName;

  await prisma.$transaction(async (tx) => {
    const current = await tx.branch.findUnique({ where: { name: currentName } });
    if (!current) throw notFound("Room not found");
    if (await tx.branch.findUnique({ where: { name: nextName } })) {
      throw badRequest("A room with that name already exists");
    }

    const markets = await tx.market.findMany({
      select: { id: true, homeBranches: true },
    });
    for (const market of markets) {
      const homeBranches = Array.isArray(market.homeBranches)
        ? market.homeBranches.map(String)
        : [];
      if (homeBranches.includes(currentName)) {
        await tx.market.update({
          where: { id: market.id },
          data: {
            homeBranches: homeBranches.map((branch) =>
              branch === currentName ? nextName : branch,
            ),
          },
        });
      }
    }

    await tx.user.updateMany({
      where: { branch: currentName },
      data: { branch: nextName },
    });
    await tx.branchExam.updateMany({
      where: { branch: currentName },
      data: { branch: nextName },
    });
    await tx.branch.update({
      where: { name: currentName },
      data: { name: nextName },
    });
    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: "rename_branch",
        detail: { from: currentName, to: nextName },
      },
    });
  });

  return nextName;
}

export async function deleteBranch(adminId, rawName) {
  const name = normalizeBranch(rawName);

  await prisma.$transaction(async (tx) => {
    const branch = await tx.branch.findUnique({ where: { name } });
    if (!branch) throw notFound("Room not found");

    const markets = await tx.market.findMany({
      select: { id: true, status: true, homeBranches: true },
    });
    const relatedMarkets = markets
      .map((market) => {
        const homeBranches = Array.isArray(market.homeBranches)
          ? market.homeBranches.map(String)
          : [];
        return {
          ...market,
          homeBranches,
          remainingBranches: homeBranches.filter(
            (item) => normalizeBranch(item) !== name,
          ),
        };
      })
      .filter((market) => market.remainingBranches.length !== market.homeBranches.length);

    const disposableDrafts = relatedMarkets.filter(
      (market) => market.status === "draft" && market.remainingBranches.length === 0,
    );
    const refundableMarkets = relatedMarkets.filter(
      (market) =>
        market.status !== "draft" &&
        market.status !== "settled" &&
        market.remainingBranches.length === 0,
    );
    const preservedMarkets = relatedMarkets.filter(
      (market) => !disposableDrafts.some((draft) => draft.id === market.id),
    );

    const now = new Date();
    let callsRefunded = 0;
    let pointsRefunded = 0;
    for (const market of refundableMarkets) {
      const bets = await tx.bet.findMany({
        where: { topic: { marketId: market.id } },
        select: { id: true, userId: true, stake: true },
      });

      if (bets.length) {
        for (const bet of bets) {
          await tx.bet.update({
            where: { id: bet.id },
            data: { payout: bet.stake },
          });
        }
        await tx.ledger.createMany({
          data: bets.map((bet) => ({
            userId: bet.userId,
            marketId: market.id,
            betId: bet.id,
            amount: bet.stake,
            reason: "refund",
            createdAt: now,
          })),
        });
        callsRefunded += bets.length;
        pointsRefunded += bets.reduce((sum, bet) => sum + bet.stake, 0);
      }

      await tx.topic.updateMany({
        where: { marketId: market.id },
        data: { outcome: "void" },
      });
      await tx.market.update({
        where: { id: market.id },
        data: { status: "settled", settledAt: now },
      });
    }

    if (disposableDrafts.length) {
      const deleted = await tx.market.deleteMany({
        where: {
          id: { in: disposableDrafts.map((market) => market.id) },
          status: "draft",
        },
      });
      if (deleted.count !== disposableDrafts.length) {
        throw badRequest("A draft changed while the room was being deleted. Try again.");
      }
    }

    for (const market of preservedMarkets) {
      await tx.market.update({
        where: { id: market.id },
        data: { homeBranches: market.remainingBranches },
      });
    }

    const players = await tx.user.updateMany({
      where: { branch: name },
      data: { branch: null },
    });
    const schedules = await tx.branchExam.deleteMany({ where: { branch: name } });
    await tx.branch.delete({ where: { name } });
    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: "purge_branch",
        detail: {
          branch: name,
          players_detached: players.count,
          schedules_deleted: schedules.count,
          draft_subjects_deleted: disposableDrafts.length,
          markets_detached: preservedMarkets.length,
          subjects_voided: refundableMarkets.length,
          calls_refunded: callsRefunded,
          points_refunded: pointsRefunded,
        },
      },
    });
  }, { isolationLevel: "Serializable" });

  return { ok: true };
}
