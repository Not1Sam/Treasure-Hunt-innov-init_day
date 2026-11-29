import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import type { Role, QuestType } from "@prisma/client";

export async function GET() {
  try {
    const session = await getServerSession();
    if (
      !session ||
      (session.role !== "STAFF" && session.role !== "GAME_MASTER")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [teams, users, quests, duels, config] = await Promise.all([
      prisma.team.findMany({
        include: {
          members: {
            select: {
              id: true,
              name: true,
              email: true,
              votedForId: true,
              assignedQuestId: true,
            },
          },
          completions: {
            include: { quest: { select: { id: true, title: true, type: true } } },
          },
        },
        orderBy: { points: "desc" },
      }),
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isVerified: true,
          teamId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.quest.findMany({
        orderBy: { sortOrder: "asc" },
      }),
      prisma.teamDuel.findMany({
        include: {
          challenger: { select: { id: true, name: true } },
          defender: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.gameConfig.findUnique({ where: { id: "singleton" } }),
    ]);

    return NextResponse.json({
      teams,
      users,
      quests,
      duels,
      config,
    });
  } catch (err) {
    console.error("[Admin Dashboard GET Error]", err);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "GAME_MASTER") {
      return NextResponse.json(
        { error: "Game Master role required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;

    if (action === "VERIFY_USER") {
      await prisma.user.update({
        where: { id: body.userId },
        data: { isVerified: true, verifyCode: null },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "SET_USER_ROLE") {
      await prisma.user.update({
        where: { id: body.userId },
        data: { role: body.role as Role },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "CREATE_QUEST") {
      const quest = await prisma.quest.create({
        data: {
          title: body.title,
          description: body.description || "",
          standLocation: body.standLocation || "",
          type: (body.type as QuestType) || "MAIN_TASK",
          basePoints: Number(body.basePoints) || 15,
          maxAssignees: Number(body.maxAssignees) || 2,
          isRequired: body.type !== "SIDE_QUEST",
        },
      });
      return NextResponse.json({ ok: true, quest });
    }

    if (action === "UPDATE_CONFIG") {
      const config = await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: {
          targetPointsForTreasure: Number(body.targetPointsForTreasure) || 40,
          requireAllMainTasks: Boolean(body.requireAllMainTasks),
          defaultDuelWager: Number(body.defaultDuelWager) || 3,
          duelChallengerWinMultiplier:
            Number(body.duelChallengerWinMultiplier) || 1.0,
          duelChallengerLossPenalty:
            Number(body.duelChallengerLossPenalty) || 1.0,
          duelDefenderWinMultiplier:
            Number(body.duelDefenderWinMultiplier) || 2.0,
          finalTreasureClue:
            body.finalTreasureClue ||
            "Present this screen to the Game Master to claim the Final Treasure!",
        },
        create: {
          id: "singleton",
          targetPointsForTreasure: Number(body.targetPointsForTreasure) || 40,
        },
      });
      return NextResponse.json({ ok: true, config });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[Admin Dashboard POST Error]", err);
    return NextResponse.json(
      { error: "Failed to execute admin action" },
      { status: 500 }
    );
  }
}
