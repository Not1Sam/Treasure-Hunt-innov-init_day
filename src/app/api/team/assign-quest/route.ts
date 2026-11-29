import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { questId } = await req.json();

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        team: {
          include: { members: true, completions: true },
        },
      },
    });

    if (!user?.team) {
      return NextResponse.json(
        { error: "You must be in an active team." },
        { status: 400 }
      );
    }

    // Unassign if questId is null or matches current
    if (!questId || user.assignedQuestId === questId) {
      await prisma.user.update({
        where: { id: user.id },
        data: { assignedQuestId: null },
      });
      return NextResponse.json({ ok: true, assignedQuestId: null });
    }

    const quest = await prisma.quest.findUnique({ where: { id: questId } });
    if (!quest || !quest.isActive) {
      return NextResponse.json({ error: "Quest not found." }, { status: 404 });
    }

    // Check if already completed by this team
    const alreadyDone = user.team.completions.some(
      (c) => c.questId === questId
    );
    if (alreadyDone) {
      return NextResponse.json(
        { error: "Your team already completed this task!" },
        { status: 400 }
      );
    }

    // Enforce maxAssignees (especially for 1-2 member Side Quests)
    const currentlyAssignedCount = user.team.members.filter(
      (m) => m.assignedQuestId === questId && m.id !== user.id
    ).length;

    if (currentlyAssignedCount >= quest.maxAssignees) {
      return NextResponse.json(
        {
          error: `Maximum ${quest.maxAssignees} teammate(s) can be assigned to this activity at once.`,
        },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { assignedQuestId: questId },
    });

    return NextResponse.json({ ok: true, assignedQuestId: questId });
  } catch (err) {
    console.error("[Assign Quest Error]", err);
    return NextResponse.json(
      { error: "Failed to assign task." },
      { status: 500 }
    );
  }
}
