import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const rawName = String(body.teamName || "").trim();
    if (!rawName || rawName.length < 2 || rawName.length > 32) {
      return NextResponse.json(
        { error: "Team name must be between 2 and 32 characters." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { team: true },
    });

    if (!user || !user.team) {
      return NextResponse.json(
        { error: "You do not belong to a team." },
        { status: 400 }
      );
    }

    if (user.team.status !== "NAMING") {
      return NextResponse.json(
        { error: "Team naming is not currently open for your team." },
        { status: 400 }
      );
    }

    if (user.team.leaderId !== user.id) {
      return NextResponse.json(
        { error: "Only the elected Team Leader can set the team name." },
        { status: 403 }
      );
    }

    const existing = await prisma.team.findFirst({
      where: {
        name: { equals: rawName, mode: "insensitive" },
        id: { not: user.team.id },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Team name "${rawName}" is already taken! Pick another one.` },
        { status: 409 }
      );
    }

    const updated = await prisma.team.update({
      where: { id: user.team.id },
      data: {
        name: rawName,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Team "${updated.name}" is locked in and ready!`,
      team: updated,
    });
  } catch (err) {
    console.error("[Team Name API Error]", err);
    return NextResponse.json(
      { error: "Failed to set team name." },
      { status: 500 }
    );
  }
}
