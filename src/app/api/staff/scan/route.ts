import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { decodeQRToken, verifyQRTokenSignature } from "@/lib/qr-crypto";

/**
 * Helper to check if a team has met the requirements to unlock the Team Leader's Master Team QR (`READY_FINAL`).
 */
async function evaluateTeamReadyForFinal(teamId: string) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { completions: true },
  });
  if (!team || team.status === "COMPLETED") return;

  const config = await prisma.gameConfig.findUnique({
    where: { id: "singleton" },
  });
  const requiredMainQuests = await prisma.quest.findMany({
    where: { isActive: true, type: "MAIN_TASK", isRequired: true },
  });

  const completedQuestIds = new Set(team.completions.map((c) => c.questId));
  const allMainDone =
    requiredMainQuests.length > 0 &&
    requiredMainQuests.every((q) => completedQuestIds.has(q.id));

  const targetPoints = config?.targetPointsForTreasure ?? 40;
  const requireAllMain = config?.requireAllMainTasks ?? true;

  const qualifies =
    Boolean(config?.freeForAllMode) ||
    (requireAllMain
      ? allMainDone
      : team.points >= targetPoints || allMainDone);

  if (qualifies && team.status === "ACTIVE") {
    await prisma.team.update({
      where: { id: team.id },
      data: { status: "READY_FINAL" },
    });
  } else if (!qualifies && team.status === "READY_FINAL") {
    await prisma.team.update({
      where: { id: team.id },
      data: { status: "ACTIVE" },
    });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (
      !session ||
      (session.role !== "STAFF" && session.role !== "GAME_MASTER")
    ) {
      return NextResponse.json(
        { error: "Staff or Game Master role required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;

    // =========================================================================
    // 1. STAFF / GAME MASTER: CREATE NEW TEAM (ASSEMBLING)
    // =========================================================================
    if (action === "CREATE_TEAM") {
      const teamName = (body.teamName || "").trim();
      if (!teamName || teamName.length < 2) {
        return NextResponse.json(
          { error: "Please enter a valid Team Name." },
          { status: 400 }
        );
      }
      const existing = await prisma.team.findUnique({
        where: { name: teamName },
      });
      if (existing) {
        return NextResponse.json(
          { error: "A team with that name already exists." },
          { status: 409 }
        );
      }
      const team = await prisma.team.create({
        data: { name: teamName, status: "ASSEMBLING" },
        include: { members: true },
      });
      return NextResponse.json({
        ok: true,
        message: `Team "${team.name}" created! Now scan each member's Lobby QR code.`,
        team,
      });
    }

    // =========================================================================
    // 2. STAFF / GAME MASTER: SCAN PARTICIPANT LOBBY QR INTO TEAM
    // =========================================================================
    if (action === "SCAN_MEMBER_INTO_TEAM") {
      const { qrToken, teamId } = body;
      if (!qrToken || !teamId) {
        return NextResponse.json(
          { error: "Missing QR token or target team." },
          { status: 400 }
        );
      }

      const decoded = decodeQRToken(qrToken);
      if (!decoded || decoded.payload.t !== "LOBBY") {
        return NextResponse.json(
          { error: "Invalid Lobby QR code." },
          { status: 400 }
        );
      }

      const participant = await prisma.user.findUnique({
        where: { id: decoded.payload.id },
      });
      if (!participant) {
        return NextResponse.json(
          { error: "Participant not found." },
          { status: 404 }
        );
      }

      const validSig = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        participant.qrSecret,
        decoded.payload.ts
      );
      if (!validSig) {
        return NextResponse.json(
          { error: "QR signature expired or invalid. Ask participant to check their screen." },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: participant.id },
        data: {
          teamId,
          isVerified: true, // Scanning by Game Master also ensures verification
          votedForId: null,
        },
      });

      const updatedTeam = await prisma.team.findUnique({
        where: { id: teamId },
        include: {
          members: { select: { id: true, name: true, email: true } },
        },
      });

      return NextResponse.json({
        ok: true,
        message: `Added ${participant.name} to Team "${updatedTeam?.name}"!`,
        participant: {
          id: participant.id,
          name: participant.name,
          email: participant.email,
        },
        team: updatedTeam,
      });
    }

    // =========================================================================
    // 3. STAFF / GAME MASTER: LOCK TEAM & START IN-APP LEADER VOTE
    // =========================================================================
    if (action === "LOCK_TEAM_START_VOTING") {
      const { teamId, teamName } = body;
      const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { members: true },
      });
      if (!team) {
        return NextResponse.json({ error: "Team not found." }, { status: 404 });
      }
      if (team.members.length === 0) {
        return NextResponse.json(
          { error: "Scan at least 1 participant into the team before locking." },
          { status: 400 }
        );
      }

      const updated = await prisma.team.update({
        where: { id: teamId },
        data: {
          name: teamName ? teamName.trim() : team.name,
          status: "VOTING",
        },
        include: { members: true },
      });

      return NextResponse.json({
        ok: true,
        message: `Team "${updated.name}" is now locked! All ${updated.members.length} members can now vote for their Team Leader on their phones.`,
        team: updated,
      });
    }

    // =========================================================================
    // 4. STATION STAFF: VALIDATE MAIN TASK OR SIDE QUEST VIA PARTICIPANT QR
    // =========================================================================
    if (action === "VALIDATE_QUEST") {
      const { qrToken, questId, outcome, customPoints } = body;
      if (!qrToken || !questId) {
        return NextResponse.json(
          { error: "Please select the Stand and scan the Team QR code." },
          { status: 400 }
        );
      }

      const decoded = decodeQRToken(qrToken);
      if (!decoded) {
        return NextResponse.json(
          { error: "Unrecognized QR code format." },
          { status: 400 }
        );
      }

      let targetTeam = await prisma.team.findUnique({
        where: { id: decoded.payload.id },
        include: { members: { select: { id: true } } },
      });
      let completedById = "";
      let secretToVerify = targetTeam?.qrSecret || "";

      if (targetTeam) {
        completedById =
          targetTeam.leaderId || targetTeam.members[0]?.id || session.userId;
      } else {
        const participant = await prisma.user.findUnique({
          where: { id: decoded.payload.id },
          include: { team: { include: { members: { select: { id: true } } } } },
        });
        if (!participant || !participant.team) {
          return NextResponse.json(
            { error: "QR code does not belong to an active team." },
            { status: 400 }
          );
        }
        targetTeam = participant.team;
        completedById = participant.id;
        secretToVerify = participant.qrSecret;
      }

      const validSig = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        secretToVerify,
        decoded.payload.ts
      );
      if (!validSig) {
        return NextResponse.json(
          { error: "QR signature expired or invalid." },
          { status: 400 }
        );
      }

      if (
        targetTeam.status !== "ACTIVE" &&
        targetTeam.status !== "READY_FINAL"
      ) {
        return NextResponse.json(
          {
            error: `Team "${targetTeam.name}" is currently in ${targetTeam.status} phase (must finish leader vote first).`,
          },
          { status: 400 }
        );
      }

      const quest = await prisma.quest.findUnique({ where: { id: questId } });
      if (!quest) {
        return NextResponse.json(
          { error: "Selected Stand not found." },
          { status: 404 }
        );
      }

      const existingCompletion = await prisma.questCompletion.findUnique({
        where: {
          teamId_questId: {
            teamId: targetTeam.id,
            questId: quest.id,
          },
        },
      });

      if (existingCompletion) {
        return NextResponse.json(
          {
            error: `Team "${targetTeam.name}" has ALREADY completed "${quest.title}"!`,
          },
          { status: 409 }
        );
      }

      const gameCfg = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });

      const outcomePts =
        outcome === "WINNER"
          ? gameCfg?.standWinPoints ?? 15
          : outcome === "LOSER"
          ? gameCfg?.standLosePoints ?? 5
          : outcome === "FIRST"
          ? gameCfg?.bracketFirstPoints ?? 15
          : outcome === "SECOND"
          ? gameCfg?.bracketSecondPoints ?? 10
          : outcome === "THIRD"
          ? gameCfg?.bracketThirdPoints ?? 5
          : outcome === "FOURTH"
          ? gameCfg?.bracketFourthPoints ?? 0
          : null;

      const parsedPoints =
        outcomePts !== null
          ? outcomePts
          : customPoints !== undefined &&
            customPoints !== null &&
            customPoints !== "" &&
            !Number.isNaN(Number(customPoints))
          ? Math.max(0, Math.min(1000, Math.round(Number(customPoints))))
          : quest.basePoints;

      const outcomeLabel =
        outcome === "WINNER"
          ? " (WINNER)"
          : outcome === "LOSER"
          ? " (LOSER)"
          : outcome === "FIRST"
          ? " (1st Place)"
          : outcome === "SECOND"
          ? " (2nd Place)"
          : outcome === "THIRD"
          ? " (3rd Place)"
          : outcome === "FOURTH"
          ? " (4th Place)"
          : "";

      await prisma.$transaction([
        prisma.questCompletion.create({
          data: {
            teamId: targetTeam.id,
            questId: quest.id,
            completedById,
            validatedById: session.userId,
            pointsAwarded: parsedPoints,
          },
        }),
        prisma.team.update({
          where: { id: targetTeam.id },
          data: {
            points: { increment: parsedPoints },
          },
        }),
      ]);

      await evaluateTeamReadyForFinal(targetTeam.id);

      const updatedTeam = await prisma.team.findUnique({
        where: { id: targetTeam.id },
      });

      return NextResponse.json({
        ok: true,
        message: `Recorded${outcomeLabel} for Team "${targetTeam.name}" on "${quest.title}"! +${parsedPoints} pts!`,
        team: updatedTeam,
      });
    }

    // =========================================================================
    // 4B. STATION STAFF: VALIDATE TASK BY SELECTING TEAM DIRECTLY (NO QR)
    // =========================================================================
    if (action === "VALIDATE_QUEST_BY_TEAM") {
      const { questId, teamId, placement, customPoints } = body;
      if (!questId || !teamId) {
        return NextResponse.json(
          { error: "Please select both a Task/Stand and a Team." },
          { status: 400 }
        );
      }

      const [team, quest] = await Promise.all([
        prisma.team.findUnique({
          where: { id: teamId },
          include: { members: { select: { id: true } } },
        }),
        prisma.quest.findUnique({ where: { id: questId } }),
      ]);

      if (!team) {
        return NextResponse.json({ error: "Team not found." }, { status: 404 });
      }
      if (!quest) {
        return NextResponse.json({ error: "Task/Stand not found." }, { status: 404 });
      }
      if (team.status !== "ACTIVE" && team.status !== "READY_FINAL") {
        return NextResponse.json(
          {
            error: `Team "${team.name}" is in ${team.status} phase (must finish leader vote first).`,
          },
          { status: 400 }
        );
      }

      const existingCompletion = await prisma.questCompletion.findUnique({
        where: {
          teamId_questId: { teamId: team.id, questId: quest.id },
        },
      });
      if (existingCompletion) {
        return NextResponse.json(
          {
            error: `Team "${team.name}" has ALREADY completed "${quest.title}"!`,
          },
          { status: 409 }
        );
      }

      const placementNum = Number(placement);
      const placementPoints =
        placementNum === 1
          ? quest.basePoints
          : placementNum === 2
          ? Math.max(1, Math.round(quest.basePoints * 0.7))
          : placementNum === 3
          ? Math.max(1, Math.round(quest.basePoints * 0.5))
          : null;

      const parsedPoints =
        placementPoints !== null
          ? placementPoints
          : customPoints !== undefined &&
            customPoints !== null &&
            customPoints !== "" &&
            !Number.isNaN(Number(customPoints))
          ? Math.max(0, Math.min(1000, Math.round(Number(customPoints))))
          : quest.basePoints;

      const placementLabel =
        placementNum === 1
          ? " (1st Place)"
          : placementNum === 2
          ? " (2nd Place)"
          : placementNum === 3
          ? " (3rd Place)"
          : "";

      const completedById =
        team.leaderId || team.members[0]?.id || session.userId;

      await prisma.$transaction([
        prisma.questCompletion.create({
          data: {
            teamId: team.id,
            questId: quest.id,
            completedById,
            validatedById: session.userId,
            pointsAwarded: parsedPoints,
          },
        }),
        prisma.team.update({
          where: { id: team.id },
          data: { points: { increment: parsedPoints } },
        }),
      ]);

      await evaluateTeamReadyForFinal(team.id);

      const updatedTeam = await prisma.team.findUnique({
        where: { id: team.id },
      });

      return NextResponse.json({
        ok: true,
        message: `Validated "${quest.title}" for Team "${team.name}"${placementLabel}! +${parsedPoints} pts!`,
        team: updatedTeam,
      });
    }

    // =========================================================================
    // 5. STAFF / REFEREE: SCAN TEAM DUEL QR OR RESOLVE TEAM-VS-TEAM CHALLENGE
    // =========================================================================
    if (action === "SCAN_DUEL_TEAM_QR") {
      const { qrToken } = body;
      const decoded = decodeQRToken(qrToken || "");
      if (!decoded) {
        return NextResponse.json(
          { error: "Unrecognized QR code." },
          { status: 400 }
        );
      }

      // Accept either a Team DUEL QR or a Participant TASK QR (resolves their team)
      let team = null;
      if (decoded.payload.t === "DUEL" || decoded.payload.t === "FINAL") {
        team = await prisma.team.findUnique({
          where: { id: decoded.payload.id },
        });
        if (
          team &&
          !verifyQRTokenSignature(
            decoded.payloadB64,
            decoded.signature,
            team.qrSecret,
            decoded.payload.ts
          )
        ) {
          return NextResponse.json(
            { error: "Invalid or expired Team Duel QR signature." },
            { status: 400 }
          );
        }
      } else {
        const user = await prisma.user.findUnique({
          where: { id: decoded.payload.id },
          include: { team: true },
        });
        if (
          user &&
          verifyQRTokenSignature(
            decoded.payloadB64,
            decoded.signature,
            user.qrSecret,
            decoded.payload.ts
          )
        ) {
          team = user.team;
        }
      }

      if (!team) {
        return NextResponse.json(
          { error: "Could not resolve an active Team from this QR code." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: `Scanned Team "${team.name}" (${team.points} pts)!`,
        team: { id: team.id, name: team.name, points: team.points },
      });
    }

    if (action === "RESOLVE_TEAM_DUEL") {
      const { duelId, challengerTeamId, defenderTeamId, wagerPoints, winner, challengeTitle } = body;
      if (!challengerTeamId || !defenderTeamId || challengerTeamId === defenderTeamId) {
        return NextResponse.json(
          { error: "Select two distinct teams for the challenge." },
          { status: 400 }
        );
      }

      const config = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const wager = Math.max(1, Number(wagerPoints) || config?.defaultDuelWager || 3);
      const winReward = Math.round(
        wager * (config?.duelChallengerWinMultiplier ?? 1.0)
      );
      const lossPenalty = Math.round(
        wager * (config?.duelChallengerLossPenalty ?? 1.0)
      );
      const defenderBonus = Math.round(
        wager * (config?.duelDefenderWinMultiplier ?? 2.0)
      );

      const challengerWon = winner === "CHALLENGER";

      const duel = await prisma.$transaction(async (tx) => {
        const resolvedDuel = duelId
          ? await tx.teamDuel.update({
              where: { id: duelId },
              data: {
                status: challengerWon ? "CHALLENGER_WON" : "DEFENDER_WON",
                validatedByStaffId: session.userId,
                resolvedAt: new Date(),
              },
              include: { challenger: true, defender: true },
            })
          : await tx.teamDuel.create({
              data: {
                challengerTeamId,
                defenderTeamId,
                challengeTitle: challengeTitle || "Placeholder Team Challenge",
                wagerPoints: wager,
                challengerWinReward: winReward,
                challengerLossPenalty: lossPenalty,
                defenderWinReward: defenderBonus,
                status: challengerWon ? "CHALLENGER_WON" : "DEFENDER_WON",
                validatedByStaffId: session.userId,
                resolvedAt: new Date(),
              },
              include: { challenger: true, defender: true },
            });

        if (challengerWon) {
          await tx.team.update({
            where: { id: challengerTeamId },
            data: { points: { increment: resolvedDuel.challengerWinReward } },
          });
        } else {
          const currentChallenger = await tx.team.findUnique({
            where: { id: challengerTeamId },
          });
          const newChallengerPts = Math.max(
            0,
            (currentChallenger?.points || 0) - resolvedDuel.challengerLossPenalty
          );
          await tx.team.update({
            where: { id: challengerTeamId },
            data: { points: newChallengerPts },
          });
          await tx.team.update({
            where: { id: defenderTeamId },
            data: { points: { increment: resolvedDuel.defenderWinReward } },
          });
        }

        return resolvedDuel;
      });

      await evaluateTeamReadyForFinal(challengerTeamId);
      await evaluateTeamReadyForFinal(defenderTeamId);

      return NextResponse.json({
        ok: true,
        message: challengerWon
          ? `Challenger "${duel.challenger.name}" WON the challenge! (+${duel.challengerWinReward} pts)`
          : `Challenger "${duel.challenger.name}" lost (-${duel.challengerLossPenalty} pts)! Defender "${duel.defender.name}" wins +${duel.defenderWinReward} pts!`,
        duel,
      });
    }

    // =========================================================================
    // 6. GAME MASTER: VALIDATE TEAM LEADER'S MASTER TEAM QR FOR FINAL TREASURE
    // =========================================================================
    if (action === "VALIDATE_FINAL_TREASURE") {
      if (session.role !== "GAME_MASTER") {
        return NextResponse.json(
          { error: "Only the Game Master can validate the Master Team QR code." },
          { status: 403 }
        );
      }

      const { qrToken } = body;
      const decoded = decodeQRToken(qrToken || "");
      if (!decoded || decoded.payload.t !== "FINAL") {
        return NextResponse.json(
          {
            error:
              "This is not a Master Team QR code. Only the Team Leader's unlocked Final QR code can unlock the treasure.",
          },
          { status: 400 }
        );
      }

      const team = await prisma.team.findUnique({
        where: { id: decoded.payload.id },
        include: { members: true, completions: true },
      });

      if (!team) {
        return NextResponse.json({ error: "Team not found." }, { status: 404 });
      }

      const validSig = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        team.qrSecret,
        decoded.payload.ts
      );
      if (!validSig) {
        return NextResponse.json(
          { error: "Invalid or expired Master Team QR signature." },
          { status: 400 }
        );
      }

      if (team.status !== "READY_FINAL" && team.status !== "COMPLETED") {
        return NextResponse.json(
          {
            error: `Team "${team.name}" has not finished all required tasks yet!`,
          },
          { status: 400 }
        );
      }

      const updated = await prisma.team.update({
        where: { id: team.id },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json({
        ok: true,
        message: `TREASURE ACCESS GRANTED for Team "${updated.name}"! All teammates' phones have now unlocked the Final Treasure location.`,
        team: updated,
      });
    }

    // =========================================================================
    // 7. STAFF: QUICK BONUS OR HINT PENALTY ADJUSTMENT
    // =========================================================================
    if (action === "ADJUST_TEAM_POINTS") {
      const teamId = String(body.teamId || "");
      const delta = Number(body.delta);
      const reason = String(body.reason || "Staff Adjustment").trim();
      if (!teamId || Number.isNaN(delta) || delta === 0) {
        return NextResponse.json(
          { error: "Select a team and a non-zero point adjustment." },
          { status: 400 }
        );
      }
      const updated = await prisma.team.update({
        where: { id: teamId },
        data: { points: { increment: Math.round(delta) } },
      });
      await evaluateTeamReadyForFinal(updated.id);
      return NextResponse.json({
        ok: true,
        message: `${delta > 0 ? "+" : ""}${Math.round(delta)} pts for "${updated.name}" (${reason}). New total: ${updated.points} pts.`,
        team: updated,
      });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[Staff Scan API Error]", err);
    return NextResponse.json(
      { error: "Scan processing failed." },
      { status: 500 }
    );
  }
}
