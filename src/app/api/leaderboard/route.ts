import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { settleExpiredRansomware } from "@/lib/ransomware-settle";

export async function GET() {
  try {
    await settleExpiredRansomware();

    const [config, teams, activeAttacks] = await Promise.all([
      prisma.gameConfig.findUnique({ where: { id: "singleton" } }),
      prisma.team.findMany({
        where: {
          status: { in: ["ACTIVE", "READY_FINAL", "COMPLETED"] },
        },
        select: {
          id: true,
          name: true,
          points: true,
          status: true,
          _count: { select: { members: true, completions: true } },
        },
        orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
      }),
      prisma.ransomwareAttack.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          cypherType: true,
          expiresAt: true,
          attackerTeam: { select: { id: true, name: true } },
          targetTeam: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      config: {
        organizationName: config?.organizationName || "EMSI Innovation Club",
        eventTitle: config?.eventTitle || "RI Discovery Day",
        broadcastMessage: config?.broadcastMessage || null,
        finalTreasureReleased: Boolean(config?.finalTreasureReleased),
      },
      teams,
      activeAttacks,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[Leaderboard API Error]", err);
    return NextResponse.json(
      { error: "Failed to load leaderboard" },
      { status: 500 }
    );
  }
}
