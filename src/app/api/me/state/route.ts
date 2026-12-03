import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { signQRToken } from "@/lib/qr-crypto";
import { settleExpiredRansomware } from "@/lib/ransomware-settle";
import { buildRansomwareClue } from "@/lib/cypher";

export async function GET() {
  try {
    await settleExpiredRansomware();

    const config =
      (await prisma.gameConfig.findUnique({ where: { id: "singleton" } })) || {
        organizationName: "Placeholder Organization Name",
        eventTitle: "Placeholder Initiation Day Treasure Hunt",
        eventSubtitle:
          "Complete stations, side quests, and team challenges to unlock the treasure.",
        targetPointsForTreasure: 45,
        requireAllMainTasks: true,
        defaultDuelWager: 3,
        duelChallengerWinMultiplier: 1,
        duelChallengerLossPenalty: 1,
        duelDefenderWinMultiplier: 2,
        duelRulesDescription:
          "Placeholder Challenge Rules: The initiating team must win the challenge to earn the reward. If they lose, they lose progression and the challenged team wins double progression.",
        finalTreasureClue:
          "Placeholder Final Treasure Location & Clue — Update this in the Admin Panel!",
      };

    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { authenticated: false, config },
        { status: 200 }
      );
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
            unlocks: {
              select: {
                questId: true,
                createdAt: true,
              },
            },
            duelsInitiated: {
              include: {
                challenger: { select: { id: true, name: true, points: true } },
                defender: { select: { id: true, name: true, points: true } },
              },
              orderBy: { createdAt: "desc" },
              take: 15,
            },
            duelsDefended: {
              include: {
                challenger: { select: { id: true, name: true, points: true } },
                defender: { select: { id: true, name: true, points: true } },
              },
              orderBy: { createdAt: "desc" },
              take: 15,
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { authenticated: false, config },
        { status: 200 }
      );
    }

    const [quests, allTeams, treasureSteps, ransomwareWords, activeAttack] =
      await Promise.all([
        prisma.quest.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        }),
        prisma.team.findMany({
          where: {
            status: { in: ["ACTIVE", "READY_FINAL", "COMPLETED"] },
          },
          select: {
            id: true,
            name: true,
            points: true,
            status: true,
          },
          orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
        }),
        prisma.treasureStep.findMany({
          where: { isActive: true },
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        }),
        prisma.ransomwareWord.findMany({
          where: { isActive: true },
          select: { id: true, word: true, category: true },
          orderBy: { createdAt: "asc" },
        }),
        user.team
          ? prisma.ransomwareAttack.findFirst({
              where: { targetTeamId: user.team.id, status: "ACTIVE" },
              include: {
                attackerTeam: { select: { id: true, name: true } },
              },
            })
          : Promise.resolve(null),
      ]);

    const personalQrType =
      !user.team || user.team.status === "ASSEMBLING" ? "LOBBY" : "TASK";
    const personalQrToken = signQRToken(
      personalQrType,
      user.id,
      user.qrSecret
    );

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

    const unlockedSet = new Set(
      (user.team?.unlocks || []).map((u) => u.questId)
    );
    const completedSet = new Set(
      (user.team?.completions || []).map((c) => c.questId)
    );
    const isStaffOrGM = user.role === "STAFF" || user.role === "GAME_MASTER";

    const safeQuests = quests.map((q) => {
      const isUnlocked =
        isStaffOrGM ||
        !q.requireCypherUnlock ||
        unlockedSet.has(q.id) ||
        completedSet.has(q.id);
      return {
        id: q.id,
        title: q.title,
        description: q.description,
        standLocation: isUnlocked ? q.standLocation : null,
        type: q.type,
        basePoints: q.basePoints,
        maxAssignees: q.maxAssignees,
        isRequired: q.isRequired,
        requireCypherUnlock: q.requireCypherUnlock,
        isUnlocked,
        sortOrder: q.sortOrder,
      };
    });

    const finalTreasureReleased = Boolean(
      (config as any)?.finalTreasureReleased
    );

    const currentTreasureStep =
      user.team &&
      finalTreasureReleased &&
      (user.team.status === "READY_FINAL" || user.team.status === "COMPLETED") &&
      treasureSteps.length > 0 &&
      user.team.treasureStepIndex < treasureSteps.length
        ? treasureSteps[user.team.treasureStepIndex]
        : null;

    const treasureChain = user.team
      ? {
          released: finalTreasureReleased,
          totalSteps: treasureSteps.length,
          currentStepIndex: user.team.treasureStepIndex,
          completedAllSteps:
            finalTreasureReleased &&
            (treasureSteps.length === 0 ||
              user.team.treasureStepIndex >= treasureSteps.length),
          currentStep: currentTreasureStep
            ? {
                id: currentTreasureStep.id,
                stepOrder: currentTreasureStep.stepOrder,
                title: currentTreasureStep.title,
                riddleText: currentTreasureStep.riddleText,
                hasAnswer: Boolean(currentTreasureStep.cypherAnswer),
              }
            : null,
        }
      : null;

    const activeRansomware = activeAttack
      ? {
          id: activeAttack.id,
          attackerTeamName: activeAttack.attackerTeam.name,
          encryptedText: activeAttack.encryptedText,
          cluesUsed: activeAttack.cluesUsed,
          clues: buildRansomwareClue(
            activeAttack.cypherType,
            activeAttack.cypherHint,
            activeAttack.plainWord,
            activeAttack.cluesUsed
          ),
          expiresAt: activeAttack.expiresAt.toISOString(),
        }
      : null;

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
            ransomwareCharges: user.team.ransomwareCharges,
            members: user.team.members,
            completions: user.team.completions,
            unlocks: user.team.unlocks,
            duelsInitiated: user.team.duelsInitiated,
            duelsDefended: user.team.duelsDefended,
            teamDuelQrToken,
            teamLeaderFinalQrToken,
            treasureStepIndex: user.team.treasureStepIndex,
          }
        : null,
      treasureChain,
      activeRansomware,
      ransomwareWords,
      leaderboard: allTeams,
      otherTeams: allTeams.filter((t) => t.id !== user.teamId),
      quests: safeQuests,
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
