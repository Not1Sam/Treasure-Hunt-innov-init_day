import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { signQRToken } from "@/lib/qr-crypto";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        team: {
          include: {
            members: {
              select: {
                id: true,
                name: true,
                email: true,
                votedForId: true,
                assignedQuestId: true,
              },
              orderBy: { createdAt: "asc" },
            },
            completions: {
              include: {
                quest: true,
              },
              orderBy: { createdAt: "desc" },
            },
            duelsInitiated: {
              include: {
                defender: { select: { id: true, name: true, points: true } },
              },
              orderBy: { createdAt: "desc" },
              take: 10,
            },
            duelsDefended: {
              include: {
                challenger: { select: { id: true, name: true, points: true } },
              },
              orderBy: { createdAt: "desc" },
              take: 10,
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    const quests = await prisma.quest.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    const config =
      (await prisma.gameConfig.findUnique({ where: { id: "singleton" } })) || {
        targetPointsForTreasure: 40,
        requireAllMainTasks: true,
        defaultDuelWager: 3,
        duelChallengerWinMultiplier: 1,
        duelChallengerLossPenalty: 1,
        duelDefenderWinMultiplier: 2,
        finalTreasureClue:
          "Present this screen to the Game Master to claim the Final Treasure!",
      };

    // Generate personal QR code token (LOBBY if no team / assembling, TASK if in active team)
    const personalQrType =
      !user.team || user.team.status === "ASSEMBLING" ? "LOBBY" : "TASK";
    const personalQrToken = signQRToken(
      personalQrType,
      user.id,
      user.qrSecret
    );

    // If user is the elected Team Leader, also provide DUEL QR and (when READY_FINAL) FINAL Master Team QR
    let teamLeaderFinalQrToken: string | null = null;
    let teamDuelQrToken: string | null = null;

    if (user.team) {
      teamDuelQrToken = signQRToken("DUEL", user.team.id, user.team.qrSecret);
      if (
        user.team.leaderId === user.id &&
        (user.team.status === "READY_FINAL" || user.team.status === "COMPLETED")
      ) {
        teamLeaderFinalQrToken = signQRToken(
          "FINAL",
          user.team.id,
          user.team.qrSecret
        );
      }
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isVerified: user.isVerified,
        teamId: user.teamId,
        votedForId: user.votedForId,
        assignedQuestId: user.assignedQuestId,
        personalQrToken,
      },
      team: user.team
        ? {
            id: user.team.id,
            name: user.team.name,
            status: user.team.status,
            leaderId: user.team.leaderId,
            points: user.team.points,
            members: user.team.members,
            completions: user.team.completions,
            duelsInitiated: user.team.duelsInitiated,
            duelsDefended: user.team.duelsDefended,
            teamDuelQrToken,
            teamLeaderFinalQrToken,
          }
        : null,
      quests,
      config,
    });
  } catch (err) {
    console.error("[State API Error]", err);
    return NextResponse.json(
      { error: "Failed to load state" },
      { status: 500 }
    );
  }
}
