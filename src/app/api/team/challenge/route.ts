import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit(`challenge:${session.userId}`, 5, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Wait ${rate.retryAfterSeconds}s before initiating another challenge.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const defenderTeamId = String(body.defenderTeamId || "").trim();
    const challengeTitle = String(
      body.challengeTitle || "Placeholder Team Challenge"
    ).trim();

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { team: true },
    });

    if (!user?.team) {
      return NextResponse.json(
        { error: "You must belong to an active team." },
        { status: 400 }
      );
    }

    if (user.team.leaderId !== user.id) {
      return NextResponse.json(
        { error: "Only your elected Team Leader can initiate a Team-vs-Team Challenge." },
        { status: 403 }
      );
    }

    if (!defenderTeamId || defenderTeamId === user.team.id) {
      return NextResponse.json(
        { error: "Please select a valid rival team to challenge." },
        { status: 400 }
      );
    }

    const defender = await prisma.team.findUnique({
      where: { id: defenderTeamId },
    });
    if (!defender) {
      return NextResponse.json(
        { error: "Target team not found." },
        { status: 404 }
      );
    }

    // Check if there is already a PENDING duel for this team
    const existingPending = await prisma.teamDuel.findFirst({
      where: {
        challengerTeamId: user.team.id,
        status: "PENDING",
      },
    });
    if (existingPending) {
      return NextResponse.json(
        {
          error:
            "Your team already has a pending challenge waiting for Staff/Referee resolution!",
        },
        { status: 409 }
      );
    }

    const config = await prisma.gameConfig.findUnique({
      where: { id: "singleton" },
    });
    const wager = Math.max(
      1,
      Number(body.wagerPoints) || config?.defaultDuelWager || 3
    );
    const winReward = Math.round(
      wager * (config?.duelChallengerWinMultiplier ?? 1.0)
    );
    const lossPenalty = Math.round(
      wager * (config?.duelChallengerLossPenalty ?? 1.0)
    );
    const defenderBonus = Math.round(
      wager * (config?.duelDefenderWinMultiplier ?? 2.0)
    );

    const duel = await prisma.teamDuel.create({
      data: {
        challengerTeamId: user.team.id,
        defenderTeamId: defender.id,
        challengeTitle,
        wagerPoints: wager,
        challengerWinReward: winReward,
        challengerLossPenalty: lossPenalty,
        defenderWinReward: defenderBonus,
        status: "PENDING",
      },
      include: {
        challenger: { select: { id: true, name: true, points: true } },
        defender: { select: { id: true, name: true, points: true } },
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Challenge issued against Team "${defender.name}" for ${wager} pts! Present your Duel QR to a Staff Referee to resolve the winner.`,
      duel,
    });
  } catch (err) {
    console.error("[Team Challenge POST Error]", err);
    return NextResponse.json(
      { error: "Could not create challenge." },
      { status: 500 }
    );
  }
}
