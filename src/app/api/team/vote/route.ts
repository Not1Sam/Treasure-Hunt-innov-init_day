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

    const rate = checkRateLimit(`vote:${session.userId}`, 10, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many vote changes. Please wait." },
        { status: 429 }
      );
    }

    const { candidateId } = await req.json();
    if (!candidateId) {
      return NextResponse.json(
        { error: "Please select a teammate to vote for." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        team: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!user?.team) {
      return NextResponse.json(
        { error: "You are not assigned to a team yet." },
        { status: 400 }
      );
    }

    if (user.team.status !== "VOTING") {
      return NextResponse.json(
        { error: "Voting is not currently open for your team." },
        { status: 400 }
      );
    }

    const isTeammate = user.team.members.some((m) => m.id === candidateId);
    if (!isTeammate) {
      return NextResponse.json(
        { error: "Selected candidate is not in your team." },
        { status: 400 }
      );
    }

    // Record user's vote (self-vote is explicitly permitted!)
    await prisma.user.update({
      where: { id: user.id },
      data: { votedForId: candidateId },
    });

    // Reload members to check if everyone has voted
    const updatedMembers = await prisma.user.findMany({
      where: { teamId: user.team.id },
      orderBy: { createdAt: "asc" },
    });

    const allVoted =
      updatedMembers.length > 0 &&
      updatedMembers.every((m) => Boolean(m.votedForId));

    if (allVoted) {
      // Tally votes
      const tally = new Map<string, number>();
      for (const m of updatedMembers) {
        if (m.votedForId) {
          tally.set(m.votedForId, (tally.get(m.votedForId) || 0) + 1);
        }
      }

      // Winner is candidate with highest votes
      let winnerId = updatedMembers[0].id;
      let maxVotes = -1;
      for (const [candId, count] of tally.entries()) {
        if (count > maxVotes) {
          maxVotes = count;
          winnerId = candId;
        }
      }

      await prisma.team.update({
        where: { id: user.team.id },
        data: {
          leaderId: winnerId,
          status: "NAMING",
        },
      });
    }

    return NextResponse.json({ ok: true, allVoted });
  } catch (err) {
    console.error("[Vote Error]", err);
    return NextResponse.json(
      { error: "Failed to record vote." },
      { status: 500 }
    );
  }
}
