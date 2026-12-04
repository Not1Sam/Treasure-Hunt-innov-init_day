import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { decodeQRToken, verifyQRTokenSignature } from "@/lib/qr-crypto";

const TREASURE_QR_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year for printed IRL QRs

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
        { error: "You must belong to a team." },
        { status: 400 }
      );
    }

    if (user.team.status !== "READY_FINAL") {
      return NextResponse.json(
        {
          error:
            "Your team must finish all required previous objectives before starting the Final Treasure Hunt.",
        },
        { status: 400 }
      );
    }

    const config = await prisma.gameConfig.findUnique({
      where: { id: "singleton" },
    });
    if (!config?.finalTreasureReleased) {
      return NextResponse.json(
        {
          error:
            "Final Treasure Hunt clues have not been released by the Game Master yet.",
        },
        { status: 403 }
      );
    }

    const steps = await prisma.treasureStep.findMany({
      where: { isActive: true },
      orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
    });

    if (steps.length === 0) {
      return NextResponse.json(
        { error: "No Final Treasure steps are configured yet." },
        { status: 400 }
      );
    }

    const currentIndex = user.team.treasureStepIndex;
    if (currentIndex >= steps.length) {
      return NextResponse.json({
        ok: true,
        completedAllSteps: true,
        message: "You have already completed all Final Treasure clues!",
      });
    }

    const currentStep = steps[currentIndex];
    const body = await req.json();
    const qrToken = String(body.qrToken || "").trim();
    const answerInput = String(body.answer || "").trim();

    let verified = false;

    if (qrToken) {
      const decoded = decodeQRToken(qrToken);
      if (decoded && decoded.payload.t === "EASTER_EGG") {
        const egg = await prisma.easterEggQR.findUnique({
          where: { id: decoded.payload.id },
        });
        if (
          egg &&
          egg.isActive &&
          verifyQRTokenSignature(
            decoded.payloadB64,
            decoded.signature,
            egg.qrSecret,
            decoded.payload.ts,
            TREASURE_QR_MAX_AGE_SECONDS
          )
        ) {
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
      }

      if (!decoded || decoded.payload.t !== "TREASURE_STEP") {
        return NextResponse.json(
          { error: "Invalid Final Treasure IRL QR code." },
          { status: 400 }
        );
      }

      if (decoded.payload.id !== currentStep.id) {
        return NextResponse.json(
          {
            error:
              "Wrong location QR! Solve your current clue and scan the QR at that specific place.",
          },
          { status: 400 }
        );
      }

      const validSig = verifyQRTokenSignature(
        decoded.payloadB64,
        decoded.signature,
        currentStep.qrSecret,
        decoded.payload.ts,
        TREASURE_QR_MAX_AGE_SECONDS
      );

      if (!validSig) {
        return NextResponse.json(
          { error: "Treasure QR signature verification failed." },
          { status: 400 }
        );
      }

      verified = true;
    } else if (answerInput && currentStep.cypherAnswer) {
      if (
        answerInput.toLowerCase() ===
        currentStep.cypherAnswer.trim().toLowerCase()
      ) {
        verified = true;
      } else {
        return NextResponse.json(
          { error: "Incorrect cypher answer. Try again!" },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Scan the IRL QR code (or enter the cypher answer if applicable)." },
        { status: 400 }
      );
    }

    if (!verified) {
      return NextResponse.json({ error: "Verification failed." }, { status: 400 });
    }

    const nextIndex = currentIndex + 1;
    await prisma.team.update({
      where: { id: user.team.id },
      data: { treasureStepIndex: nextIndex },
    });

    const completedAllSteps = nextIndex >= steps.length;
    const nextStep = completedAllSteps ? null : steps[nextIndex];

    return NextResponse.json({
      ok: true,
      completedAllSteps,
      message: completedAllSteps
        ? "All clues solved! The Final Treasure location is now unlocked!"
        : `Clue #${currentStep.stepOrder} solved! Next clue unlocked: "${nextStep?.title}"`,
      nextStep: nextStep
        ? {
            id: nextStep.id,
            stepOrder: nextStep.stepOrder,
            title: nextStep.title,
            riddleText: nextStep.riddleText,
            hasAnswer: Boolean(nextStep.cypherAnswer),
          }
        : null,
    });
  } catch (err) {
    console.error("[Scan Treasure Step API Error]", err);
    return NextResponse.json(
      { error: "Failed to verify Treasure Hunt clue" },
      { status: 500 }
    );
  }
}
