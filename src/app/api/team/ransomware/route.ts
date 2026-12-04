import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { encryptClubWord, type CypherType } from "@/lib/cypher";
import { settleExpiredRansomware } from "@/lib/ransomware-settle";

export async function POST(req: Request) {
  try {
    await settleExpiredRansomware();

    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { team: true },
    });

    if (!user || !user.team) {
      return NextResponse.json(
        { error: "You must belong to a team." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { action } = body;

    const config = await prisma.gameConfig.findUnique({
      where: { id: "singleton" },
    });
    const durationSec = config?.ransomwareDurationSec ?? 300;
    const clueCost = config?.ransomwareClueCost ?? 4;
    const failPenalty = config?.ransomwareFailPenalty ?? 8;

    // =========================================================================
    // 1. TEAM LEADER: LAUNCH RANSOMWARE ATTACK
    // =========================================================================
    if (action === "LAUNCH") {
      if (user.team.leaderId !== user.id) {
        return NextResponse.json(
          { error: "Only the elected Team Leader can launch a Ransomware Attack." },
          { status: 403 }
        );
      }

      if (user.team.ransomwareCharges <= 0) {
        return NextResponse.json(
          { error: "No Ransomware Attack charges remaining (max 2 per team)." },
          { status: 400 }
        );
      }

      if (
        user.team.status !== "ACTIVE" &&
        user.team.status !== "READY_FINAL"
      ) {
        return NextResponse.json(
          { error: "Your team must be active in the hunt to attack." },
          { status: 400 }
        );
      }

      const targetTeamId = String(body.targetTeamId || "");
      const cypherType = String(body.cypherType || "").toUpperCase() as CypherType;
      const wordId = String(body.wordId || "");

      if (
        !targetTeamId ||
        targetTeamId === user.team.id ||
        !["CAESAR", "REVERSE", "A1Z26"].includes(cypherType) ||
        !wordId
      ) {
        return NextResponse.json(
          { error: "Select a valid target team, cypher type, and club word." },
          { status: 400 }
        );
      }

      const [targetTeam, wordRow, existingActiveOnTarget] = await Promise.all([
        prisma.team.findUnique({ where: { id: targetTeamId } }),
        prisma.ransomwareWord.findUnique({ where: { id: wordId } }),
        prisma.ransomwareAttack.findFirst({
          where: { targetTeamId, status: "ACTIVE" },
        }),
      ]);

      if (!targetTeam || targetTeam.status === "ASSEMBLING" || targetTeam.status === "VOTING") {
        return NextResponse.json(
          { error: "Target team is not active in the hunt yet." },
          { status: 400 }
        );
      }

      if (existingActiveOnTarget) {
        return NextResponse.json(
          { error: `Team "${targetTeam.name}" is already under a Ransomware Attack!` },
          { status: 409 }
        );
      }

      if (!wordRow || !wordRow.isActive) {
        return NextResponse.json(
          { error: "Selected Club Word is not available." },
          { status: 400 }
        );
      }

      const { encryptedText, cypherHint } = encryptClubWord(
        wordRow.word,
        cypherType
      );
      const expiresAt = new Date(Date.now() + durationSec * 1000);

      await prisma.$transaction([
        prisma.team.update({
          where: { id: user.team.id },
          data: { ransomwareCharges: { decrement: 1 } },
        }),
        prisma.ransomwareAttack.create({
          data: {
            attackerTeamId: user.team.id,
            targetTeamId: targetTeam.id,
            cypherType,
            cypherHint,
            plainWord: wordRow.word.trim().toUpperCase(),
            encryptedText,
            expiresAt,
          },
        }),
      ]);

      return NextResponse.json({
        ok: true,
        message: `Ransomware launched against "${targetTeam.name}"! They have ${Math.round(durationSec / 60)} minutes to decrypt it.`,
      });
    }

    // =========================================================================
    // 2. VICTIM TEAM: REQUEST A CLUE (TRANSFERS POINTS TO ATTACKER)
    // =========================================================================
    if (action === "USE_CLUE") {
      const attack = await prisma.ransomwareAttack.findFirst({
        where: { targetTeamId: user.team.id, status: "ACTIVE" },
        include: { attackerTeam: true },
      });

      if (!attack) {
        return NextResponse.json(
          { error: "No active ransomware attack on your team." },
          { status: 404 }
        );
      }

      if (attack.cluesUsed >= 3) {
        return NextResponse.json(
          { error: "All 3 clues are already unlocked." },
          { status: 400 }
        );
      }

      const actualTransfer = Math.min(clueCost, Math.max(0, user.team.points));

      await prisma.$transaction([
        prisma.ransomwareAttack.update({
          where: { id: attack.id },
          data: { cluesUsed: { increment: 1 } },
        }),
        ...(actualTransfer > 0
          ? [
              prisma.team.update({
                where: { id: user.team.id },
                data: { points: { decrement: actualTransfer } },
              }),
              prisma.team.update({
                where: { id: attack.attackerTeamId },
                data: { points: { increment: actualTransfer } },
              }),
            ]
          : []),
      ]);

      return NextResponse.json({
        ok: true,
        message: `Clue #${attack.cluesUsed + 1} unlocked! (${actualTransfer} pts transferred to ${attack.attackerTeam.name})`,
      });
    }

    // =========================================================================
    // 3. VICTIM TEAM: SUBMIT DECRYPTION KEY
    // =========================================================================
    if (action === "SOLVE") {
      const guess = String(body.guess || "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ");

      if (!guess) {
        return NextResponse.json(
          { error: "Enter the decrypted word/phrase." },
          { status: 400 }
        );
      }

      const attack = await prisma.ransomwareAttack.findFirst({
        where: { targetTeamId: user.team.id, status: "ACTIVE" },
        include: { attackerTeam: true },
      });

      if (!attack) {
        return NextResponse.json(
          { error: "No active ransomware attack on your team." },
          { status: 404 }
        );
      }

      if (guess !== attack.plainWord.trim().toUpperCase()) {
        return NextResponse.json(
          { error: "Wrong decryption key! Check your cypher and try again." },
          { status: 400 }
        );
      }

      const attackerPenalty = Math.min(
        5,
        Math.max(0, attack.attackerTeam.points)
      );
      const defenderBonus = 5;
      const targetPts = config?.targetPointsForTreasure ?? 40;
      const nextDefenderPoints = user.team.points + defenderBonus;

      await prisma.$transaction([
        prisma.ransomwareAttack.update({
          where: { id: attack.id },
          data: { status: "DEFENDED", resolvedAt: new Date() },
        }),
        prisma.team.update({
          where: { id: user.team.id },
          data: {
            points: { increment: defenderBonus },
            ...(user.team.status === "ACTIVE" && nextDefenderPoints >= targetPts
              ? { status: "READY_FINAL" }
              : {}),
          },
        }),
        ...(attackerPenalty > 0
          ? [
              prisma.team.update({
                where: { id: attack.attackerTeamId },
                data: { points: { decrement: attackerPenalty } },
              }),
            ]
          : []),
      ]);

      return NextResponse.json({
        ok: true,
        message: `Cypher solved! Your team gained +${defenderBonus} pts and "${attack.attackerTeam.name}" lost ${attackerPenalty} pts!`,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("[Ransomware API Error]", err);
    return NextResponse.json(
      { error: "Ransomware action failed" },
      { status: 500 }
    );
  }
}
