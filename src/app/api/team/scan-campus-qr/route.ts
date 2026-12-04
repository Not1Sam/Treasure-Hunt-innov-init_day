import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { decodeQRToken, verifyQRTokenSignature } from "@/lib/qr-crypto";

const CAMPUS_QR_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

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
        { error: "You must belong to a team to scan campus QRs." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const qrToken = String(body.qrToken || "").trim();
    if (!qrToken) {
      return NextResponse.json(
        { error: "No QR code detected." },
        { status: 400 }
      );
    }

    const decoded = decodeQRToken(qrToken);
    if (!decoded) {
      return NextResponse.json(
        { error: "Not a valid RI Hunt QR code." },
        { status: 400 }
      );
    }

    if (decoded.payload.t === "EASTER_EGG") {
      const egg = await prisma.easterEggQR.findUnique({
        where: { id: decoded.payload.id },
      });
      if (!egg || !egg.isActive) {
        return NextResponse.json(
          { error: "This Easter Egg QR is inactive or not found." },
          { status: 404 }
        );
      }

      const valid = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        egg.qrSecret,
        decoded.payload.ts,
        CAMPUS_QR_MAX_AGE_SECONDS
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid Easter Egg QR signature." },
          { status: 400 }
        );
      }

      if (egg.bonusPoints > 0) {
        if (egg.maxClaims > 0 && egg.scanCount >= egg.maxClaims) {
          return NextResponse.json(
            { error: "This hidden envelope was already claimed by another team!" },
            { status: 409 }
          );
        }

        const alreadyClaimed = await prisma.easterEggClaim.findUnique({
          where: { eggId_teamId: { eggId: egg.id, teamId: user.team.id } },
        });
        if (alreadyClaimed) {
          return NextResponse.json(
            { error: "Your team already claimed this hidden envelope!" },
            { status: 409 }
          );
        }

        const config = await prisma.gameConfig.findUnique({
          where: { id: "singleton" },
        });
        const targetPts = config?.targetPointsForTreasure ?? 40;
        const nextPoints = user.team.points + egg.bonusPoints;

        await prisma.$transaction([
          prisma.easterEggClaim.create({
            data: { eggId: egg.id, teamId: user.team.id },
          }),
          prisma.easterEggQR.update({
            where: { id: egg.id },
            data: { scanCount: { increment: 1 } },
          }),
          prisma.team.update({
            where: { id: user.team.id },
            data: {
              points: { increment: egg.bonusPoints },
              ...(user.team.status === "ACTIVE" && nextPoints >= targetPts
                ? { status: "READY_FINAL" }
                : {}),
            },
          }),
        ]);

        return NextResponse.json({
          ok: true,
          kind: "ENVELOPE",
          bonusPoints: egg.bonusPoints,
          title: egg.title,
          message: `${egg.trollMessage} (+${egg.bonusPoints} PTS!)`,
        });
      }

      await prisma.easterEggQR.update({
        where: { id: egg.id },
        data: { scanCount: { increment: 1 } },
      });

      return NextResponse.json({
        ok: true,
        kind: "EASTER_EGG",
        title: egg.title,
        message: egg.trollMessage,
      });
    }

    if (decoded.payload.t === "TREASURE_STEP") {
      const steps = await prisma.treasureStep.findMany({
        where: { isActive: true },
        orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
      });
      if (steps.length === 0) {
        return NextResponse.json(
          { error: "No Golden Ticket steps configured yet." },
          { status: 400 }
        );
      }

      const finalStep = steps[steps.length - 1];
      const isFinalGoldenTicket = decoded.payload.id === finalStep.id;

      // If they stumbled upon the final Golden Ticket QR directly (or followed all clues), they can claim it if ACTIVE or READY_FINAL!
      if (isFinalGoldenTicket) {
        if (
          user.team.status !== "ACTIVE" &&
          user.team.status !== "READY_FINAL" &&
          user.team.status !== "COMPLETED"
        ) {
          return NextResponse.json(
            { error: "Join/activate your team first to claim the Golden Ticket!" },
            { status: 403 }
          );
        }
        const valid = verifyQRTokenSignature(
          decoded.payloadB64,
          decoded.signature,
          finalStep.qrSecret,
          decoded.payload.ts,
          CAMPUS_QR_MAX_AGE_SECONDS
        );
        if (!valid) {
          return NextResponse.json(
            { error: "Golden Ticket QR signature verification failed." },
            { status: 400 }
          );
        }

        await prisma.team.update({
          where: { id: user.team.id },
          data: {
            treasureStepIndex: steps.length,
            status: "COMPLETED",
          },
        });

        return NextResponse.json({
          ok: true,
          kind: "GOLDEN_TICKET",
          completedAllSteps: true,
          message: "GOLDEN TICKET FOUND! You won the Final Treasure Hunt!",
        });
      }

      // Intermediate clues (#1, #2) require READY_FINAL (40+ pts) and strict order
      if (user.team.status !== "READY_FINAL") {
        return NextResponse.json(
          {
            error:
              "You found a Secret Clue QR! Reach 40 points first to unlock the Secret Treasure Menu.",
          },
          { status: 403 }
        );
      }

      const currentIndex = user.team.treasureStepIndex;
      if (currentIndex >= steps.length) {
        return NextResponse.json({
          ok: true,
          kind: "GOLDEN_TICKET",
          completedAllSteps: true,
          message: "GOLDEN TICKET ALREADY CLAIMED!",
        });
      }

      const currentStep = steps[currentIndex];
      if (decoded.payload.id !== currentStep.id) {
        return NextResponse.json(
          {
            error:
              "Wrong Secret Clue QR! Follow your current clue in order (1 -> 2 -> 3).",
          },
          { status: 400 }
        );
      }

      const valid = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        currentStep.qrSecret,
        decoded.payload.ts,
        CAMPUS_QR_MAX_AGE_SECONDS
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Secret Clue QR signature verification failed." },
          { status: 400 }
        );
      }

      const nextIndex = currentIndex + 1;
      const completedAllSteps = nextIndex >= steps.length;
      await prisma.team.update({
        where: { id: user.team.id },
        data: {
          treasureStepIndex: nextIndex,
          ...(completedAllSteps ? { status: "COMPLETED" } : {}),
        },
      });

      return NextResponse.json({
        ok: true,
        kind: "GOLDEN_TICKET",
        completedAllSteps,
        message: completedAllSteps
          ? "GOLDEN TICKET FOUND! You won the Final Treasure Hunt!"
          : `Clue #${currentIndex + 1} unlocked! Check Clue #${nextIndex + 1} now!`,
      });
    }

    return NextResponse.json(
      { error: "This QR code is for Staff/Lobby scanning, not the Campus Scanner." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[Scan Campus QR Error]", err);
    return NextResponse.json(
      { error: "Failed to verify Campus QR." },
      { status: 500 }
    );
  }
}
