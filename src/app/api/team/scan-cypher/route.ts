import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { decodeQRToken, verifyQRTokenSignature } from "@/lib/qr-crypto";

const CYPHER_QR_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year for printed paper QRs

export async function POST(req: Request) {
  try {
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
        { error: "You must belong to a team before scanning cypher QR codes." },
        { status: 400 }
      );
    }

    if (
      user.team.status !== "ACTIVE" &&
      user.team.status !== "READY_FINAL"
    ) {
      return NextResponse.json(
        {
          error:
            "Your team must finish team assembly & leader election before scanning cypher QR codes.",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const token = String(body.qrToken || "").trim();
    const decoded = decodeQRToken(token);

    if (!decoded || decoded.payload.t !== "CYPHER") {
      return NextResponse.json(
        { error: "Invalid Cypher Paper QR code." },
        { status: 400 }
      );
    }

    const quest = await prisma.quest.findUnique({
      where: { id: decoded.payload.id },
    });

    if (!quest || !quest.isActive) {
      return NextResponse.json(
        { error: "Challenge for this Cypher QR was not found or is inactive." },
        { status: 404 }
      );
    }

    const validSig = verifyQRTokenSignature(
      decoded.payloadB64,
      decoded.signature,
      quest.qrSecret,
      decoded.payload.ts,
      CYPHER_QR_MAX_AGE_SECONDS
    );

    if (!validSig) {
      return NextResponse.json(
        { error: "Cypher QR signature verification failed." },
        { status: 400 }
      );
    }

    await prisma.questUnlock.upsert({
      where: {
        teamId_questId: {
          teamId: user.team.id,
          questId: quest.id,
        },
      },
      update: {},
      create: {
        teamId: user.team.id,
        questId: quest.id,
        unlockedById: user.id,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Location unlocked for "${quest.title}"!`,
      quest: {
        id: quest.id,
        title: quest.title,
        description: quest.description,
        standLocation:
          quest.standLocation || "See staff at the main innovation hall.",
        type: quest.type,
        basePoints: quest.basePoints,
      },
    });
  } catch (err) {
    console.error("[Scan Cypher API Error]", err);
    return NextResponse.json(
      { error: "Failed to verify Cypher QR code" },
      { status: 500 }
    );
  }
}
