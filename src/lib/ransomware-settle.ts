import { prisma } from "@/lib/prisma";

/**
 * Finds any ACTIVE ransomware attacks whose 5-minute timer has expired,
 * marks them DRAINED, and transfers points from targetTeam -> attackerTeam.
 */
export async function settleExpiredRansomware() {
  const now = new Date();
  const expired = await prisma.ransomwareAttack.findMany({
    where: {
      status: "ACTIVE",
      expiresAt: { lte: now },
    },
  });

  if (expired.length === 0) return;

  const config = await prisma.gameConfig.findUnique({
    where: { id: "singleton" },
  });
  const drainAmount = config?.ransomwareSuccessDrain ?? 10;

  for (const attack of expired) {
    await prisma.$transaction(async (tx) => {
      const fresh = await tx.ransomwareAttack.findUnique({
        where: { id: attack.id },
      });
      if (!fresh || fresh.status !== "ACTIVE") return;

      const target = await tx.team.findUnique({
        where: { id: fresh.targetTeamId },
      });
      const actualDrain = Math.min(drainAmount, Math.max(0, target?.points ?? 0));

      await tx.ransomwareAttack.update({
        where: { id: fresh.id },
        data: { status: "DRAINED", resolvedAt: now },
      });

      if (actualDrain > 0) {
        await tx.team.update({
          where: { id: fresh.targetTeamId },
          data: { points: { decrement: actualDrain } },
        });
        await tx.team.update({
          where: { id: fresh.attackerTeamId },
          data: { points: { increment: actualDrain } },
        });
      }
    });
  }
}
