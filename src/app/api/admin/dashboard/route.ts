import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { signQRToken } from "@/lib/qr-crypto";
import bcrypt from "bcryptjs";
import type { Role, QuestType, TeamStatus } from "@prisma/client";

export async function GET() {
  try {
    const session = await getServerSession();
    if (
      !session ||
      (session.role !== "STAFF" && session.role !== "GAME_MASTER")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      teams,
      users,
      quests,
      duels,
      config,
      treasureSteps,
      ransomwareWords,
      ransomwareAttacks,
      easterEggs,
    ] = await Promise.all([
      prisma.team.findMany({
        include: {
          members: {
            select: {
              id: true,
              name: true,
              email: true,
              votedForId: true,
              assignedQuestId: true,
            },
          },
          completions: {
            include: { quest: { select: { id: true, title: true, type: true } } },
          },
        },
        orderBy: { points: "desc" },
      }),
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isVerified: true,
          teamId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.quest.findMany({
        orderBy: { sortOrder: "asc" },
      }),
      prisma.teamDuel.findMany({
        include: {
          challenger: { select: { id: true, name: true, points: true } },
          defender: { select: { id: true, name: true, points: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.gameConfig.findUnique({ where: { id: "singleton" } }),
      prisma.treasureStep.findMany({
        orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.ransomwareWord.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.ransomwareAttack.findMany({
        include: {
          attackerTeam: { select: { id: true, name: true } },
          targetTeam: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.easterEggQR.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const appBaseUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://hunt.bungus.fyi"
    ).replace(/\/$/, "");

    const questsWithQr = quests.map((q) => ({
      ...q,
      cypherQrToken: signQRToken("CYPHER", q.id, q.qrSecret),
    }));

    const treasureStepsWithQr = treasureSteps.map((s) => ({
      ...s,
      treasureQrToken: `${appBaseUrl}/q/${signQRToken(
        "TREASURE_STEP",
        s.id,
        s.qrSecret
      )}`,
    }));

    const easterEggsWithQr = easterEggs.map((e) => ({
      ...e,
      eggQrToken: `${appBaseUrl}/q/${signQRToken(
        "EASTER_EGG",
        e.id,
        e.qrSecret
      )}`,
    }));

    return NextResponse.json({
      teams,
      users,
      quests: questsWithQr,
      duels,
      config,
      treasureSteps: treasureStepsWithQr,
      easterEggs: easterEggsWithQr,
      ransomwareWords,
      ransomwareAttacks,
    });
  } catch (err) {
    console.error("[Admin Dashboard GET Error]", err);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "GAME_MASTER") {
      return NextResponse.json(
        { error: "Game Master / Admin credentials required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;

    // -------------------------------------------------------------------------
    // USER MANAGEMENT
    // -------------------------------------------------------------------------
    if (action === "VERIFY_USER") {
      await prisma.user.update({
        where: { id: body.userId },
        data: { isVerified: true, verifyCode: null },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "VERIFY_ALL_USERS") {
      const result = await prisma.user.updateMany({
        where: { isVerified: false },
        data: { isVerified: true, verifyCode: null },
      });
      return NextResponse.json({ ok: true, count: result.count });
    }

    if (action === "TOGGLE_AUTO_VERIFY") {
      const current = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const nextVal = !(current?.autoVerifyUsers ?? false);
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { autoVerifyUsers: nextVal },
        create: { id: "singleton", autoVerifyUsers: nextVal },
      });
      return NextResponse.json({ ok: true, autoVerifyUsers: nextVal });
    }

    if (action === "SET_USER_ROLE") {
      await prisma.user.update({
        where: { id: body.userId },
        data: { role: body.role as Role },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "CREATE_STAFF_ACCOUNT") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!name || name.length < 2) {
        return NextResponse.json(
          { error: "Please enter a valid staff name." },
          { status: 400 }
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json(
          { error: `An account with ${email} already exists.` },
          { status: 409 }
        );
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const staff = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          isVerified: true,
          role: "STAFF",
        },
        select: { id: true, name: true, email: true, role: true, isVerified: true },
      });
      return NextResponse.json({ ok: true, user: staff });
    }

    if (action === "ASSIGN_USER_TEAM") {
      await prisma.user.update({
        where: { id: body.userId },
        data: { teamId: body.teamId || null },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_USER") {
      await prisma.user.delete({
        where: { id: body.userId },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // TEAM MANAGEMENT (CREATE, UPDATE POINTS/STATUS/LEADER, DELETE)
    // -------------------------------------------------------------------------
    if (action === "UPDATE_TEAM") {
      const updated = await prisma.team.update({
        where: { id: body.teamId },
        data: {
          name: body.name ? String(body.name).trim() : undefined,
          group:
            body.group !== undefined
              ? body.group
                ? String(body.group).trim()
                : null
              : undefined,
          points:
            typeof body.points === "number"
              ? Math.max(0, body.points)
              : undefined,
          status: body.status ? (body.status as TeamStatus) : undefined,
          leaderId:
            body.leaderId !== undefined ? body.leaderId || null : undefined,
        },
      });
      return NextResponse.json({ ok: true, team: updated });
    }

    if (action === "DELETE_TEAM") {
      await prisma.team.delete({
        where: { id: body.teamId },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // QUEST & SIDE QUEST FULL CRUD
    // -------------------------------------------------------------------------
    if (action === "CREATE_QUEST") {
      const count = await prisma.quest.count();
      const quest = await prisma.quest.create({
        data: {
          title: String(body.title || "Placeholder Task").trim(),
          description: String(body.description || "").trim(),
          standLocation: String(body.standLocation || "").trim(),
          cypherText: body.cypherText ? String(body.cypherText).trim() : null,
          cypherAnswer: body.cypherAnswer
            ? String(body.cypherAnswer).trim()
            : null,
          type: (body.type as QuestType) || "MAIN_TASK",
          basePoints: Number(body.basePoints) || 15,
          maxAssignees: Number(body.maxAssignees) || 2,
          isRequired:
            body.isRequired !== undefined
              ? Boolean(body.isRequired)
              : body.type !== "SIDE_QUEST",
          requireCypherUnlock:
            body.requireCypherUnlock !== undefined
              ? Boolean(body.requireCypherUnlock)
              : true,
          isActive: true,
          sortOrder: Number(body.sortOrder) || count + 1,
        },
      });
      return NextResponse.json({ ok: true, quest });
    }

    if (action === "UPDATE_QUEST") {
      const quest = await prisma.quest.update({
        where: { id: body.questId },
        data: {
          title: body.title ? String(body.title).trim() : undefined,
          description:
            body.description !== undefined
              ? String(body.description).trim()
              : undefined,
          standLocation:
            body.standLocation !== undefined
              ? String(body.standLocation).trim()
              : undefined,
          cypherText:
            body.cypherText !== undefined
              ? String(body.cypherText).trim()
              : undefined,
          cypherAnswer:
            body.cypherAnswer !== undefined
              ? String(body.cypherAnswer).trim()
              : undefined,
          type: body.type ? (body.type as QuestType) : undefined,
          basePoints:
            body.basePoints !== undefined ? Number(body.basePoints) : undefined,
          maxAssignees:
            body.maxAssignees !== undefined
              ? Number(body.maxAssignees)
              : undefined,
          isRequired:
            body.isRequired !== undefined ? Boolean(body.isRequired) : undefined,
          requireCypherUnlock:
            body.requireCypherUnlock !== undefined
              ? Boolean(body.requireCypherUnlock)
              : undefined,
          isActive:
            body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      return NextResponse.json({ ok: true, quest });
    }

    if (action === "DELETE_QUEST") {
      await prisma.quest.delete({
        where: { id: body.questId },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // FINAL TREASURE HUNT CHAIN STEPS (RIDDLE -> IRL QR -> NEXT CLUE)
    // -------------------------------------------------------------------------
    if (action === "CREATE_TREASURE_STEP") {
      const count = await prisma.treasureStep.count();
      const step = await prisma.treasureStep.create({
        data: {
          stepOrder: Number(body.stepOrder) || count + 1,
          title: String(body.title || `Clue #${count + 1}`).trim(),
          riddleText: String(body.riddleText || "").trim(),
          cypherAnswer: body.cypherAnswer
            ? String(body.cypherAnswer).trim()
            : null,
          irlLocationHint: body.irlLocationHint
            ? String(body.irlLocationHint).trim()
            : null,
          isActive: true,
        },
      });
      const appBaseUrl = (
        process.env.NEXT_PUBLIC_APP_URL || "https://hunt.bungus.fyi"
      ).replace(/\/$/, "");
      return NextResponse.json({
        ok: true,
        step: {
          ...step,
          treasureQrToken: `${appBaseUrl}/q/${signQRToken(
            "TREASURE_STEP",
            step.id,
            step.qrSecret
          )}`,
        },
      });
    }

    if (action === "UPDATE_TREASURE_STEP") {
      const step = await prisma.treasureStep.update({
        where: { id: body.stepId },
        data: {
          stepOrder:
            body.stepOrder !== undefined ? Number(body.stepOrder) : undefined,
          title: body.title ? String(body.title).trim() : undefined,
          riddleText:
            body.riddleText !== undefined
              ? String(body.riddleText).trim()
              : undefined,
          cypherAnswer:
            body.cypherAnswer !== undefined
              ? String(body.cypherAnswer).trim() || null
              : undefined,
          irlLocationHint:
            body.irlLocationHint !== undefined
              ? String(body.irlLocationHint).trim() || null
              : undefined,
          isActive:
            body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      return NextResponse.json({ ok: true, step });
    }

    if (action === "DELETE_TREASURE_STEP") {
      await prisma.treasureStep.delete({
        where: { id: body.stepId },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // CAMPUS TROLL / EASTER EGG QRs (404 ON REGULAR CAMERA, IN-APP ONLY)
    // -------------------------------------------------------------------------
    if (action === "CREATE_EASTER_EGG") {
      const title = String(body.title || "Campus Troll QR").trim();
      const trollMessage = String(
        body.trollMessage || "Nice try! That was a decoy QR — keep hunting!"
      ).trim();
      const locationNote = body.locationNote
        ? String(body.locationNote).trim()
        : null;
      const bonusPoints = Math.max(0, Math.round(Number(body.bonusPoints) || 0));
      const maxClaims =
        body.maxClaims !== undefined
          ? Math.max(0, Math.round(Number(body.maxClaims) || 0))
          : bonusPoints > 0
          ? 1
          : 0;
      const created = await prisma.easterEggQR.create({
        data: { title, trollMessage, locationNote, bonusPoints, maxClaims },
      });
      const appBaseUrl = (
        process.env.NEXT_PUBLIC_APP_URL || "https://hunt.bungus.fyi"
      ).replace(/\/$/, "");
      return NextResponse.json({
        ok: true,
        easterEgg: {
          ...created,
          eggQrToken: `${appBaseUrl}/q/${signQRToken(
            "EASTER_EGG",
            created.id,
            created.qrSecret
          )}`,
        },
      });
    }

    if (action === "UPDATE_EASTER_EGG") {
      const updated = await prisma.easterEggQR.update({
        where: { id: body.eggId },
        data: {
          title: body.title ? String(body.title).trim() : undefined,
          trollMessage:
            body.trollMessage !== undefined
              ? String(body.trollMessage).trim()
              : undefined,
          locationNote:
            body.locationNote !== undefined
              ? String(body.locationNote).trim() || null
              : undefined,
          bonusPoints:
            body.bonusPoints !== undefined
              ? Math.max(0, Math.round(Number(body.bonusPoints) || 0))
              : undefined,
          maxClaims:
            body.maxClaims !== undefined
              ? Math.max(0, Math.round(Number(body.maxClaims) || 0))
              : undefined,
          isActive:
            body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      return NextResponse.json({ ok: true, easterEgg: updated });
    }

    if (action === "DELETE_EASTER_EGG") {
      await prisma.easterEggQR.delete({
        where: { id: body.eggId },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // RANSOMWARE CLUB WORD POOL & LIVE CONTROLS
    // -------------------------------------------------------------------------
    if (action === "CREATE_RANSOMWARE_WORD") {
      const word = String(body.word || "").trim().toUpperCase();
      if (!word || word.length < 3 || !/^[A-Z0-9 ]+$/.test(word)) {
        return NextResponse.json(
          { error: "Word must be at least 3 characters (letters, numbers, spaces)." },
          { status: 400 }
        );
      }
      const created = await prisma.ransomwareWord.create({
        data: {
          word,
          category: String(body.category || "Club").trim() || "Club",
        },
      });
      return NextResponse.json({ ok: true, word: created });
    }

    if (action === "UPDATE_RANSOMWARE_WORD") {
      const word = body.word
        ? String(body.word).trim().toUpperCase()
        : undefined;
      if (word !== undefined && (word.length < 3 || !/^[A-Z0-9 ]+$/.test(word))) {
        return NextResponse.json(
          { error: "Word must be at least 3 characters (letters, numbers, spaces)." },
          { status: 400 }
        );
      }
      const updated = await prisma.ransomwareWord.update({
        where: { id: body.wordId },
        data: {
          word,
          category:
            body.category !== undefined
              ? String(body.category).trim() || "Club"
              : undefined,
          isActive:
            body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      return NextResponse.json({ ok: true, word: updated });
    }

    if (action === "DELETE_RANSOMWARE_WORD") {
      await prisma.ransomwareWord.delete({
        where: { id: body.wordId },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "CANCEL_RANSOMWARE") {
      await prisma.ransomwareAttack.update({
        where: { id: body.attackId },
        data: { status: "CANCELLED", resolvedAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "TOGGLE_FINAL_RELEASE") {
      const current = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const nextVal = !(current?.finalTreasureReleased ?? false);
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { finalTreasureReleased: nextVal },
        create: { id: "singleton", finalTreasureReleased: nextVal },
      });
      return NextResponse.json({ ok: true, finalTreasureReleased: nextVal });
    }

    if (action === "TOGGLE_GAME_STARTED") {
      const current = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const nextVal = !(current?.gameStarted ?? false);
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { gameStarted: nextVal },
        create: { id: "singleton", gameStarted: nextVal },
      });
      return NextResponse.json({ ok: true, gameStarted: nextVal });
    }

    if (action === "TOGGLE_GROUP_TOURNAMENT_MODE") {
      const current = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const nextVal = !(current?.groupTournamentMode ?? false);
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { groupTournamentMode: nextVal },
        create: { id: "singleton", groupTournamentMode: nextVal },
      });
      return NextResponse.json({ ok: true, groupTournamentMode: nextVal });
    }

    if (action === "TOGGLE_FREE_FOR_ALL") {
      const current = await prisma.gameConfig.findUnique({
        where: { id: "singleton" },
      });
      const nextVal = !(current?.freeForAllMode ?? false);
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { freeForAllMode: nextVal },
        create: { id: "singleton", freeForAllMode: nextVal },
      });

      if (nextVal) {
        // Promote all ACTIVE teams so every team immediately receives Clue #1 and is eligible to win
        await prisma.team.updateMany({
          where: { status: "ACTIVE" },
          data: { status: "READY_FINAL" },
        });
      } else {
        // Revert READY_FINAL teams that haven't reached the normal target/stands
        const targetPoints = current?.targetPointsForTreasure ?? 40;
        const requireAllMain = current?.requireAllMainTasks ?? true;
        const requiredMainQuests = await prisma.quest.findMany({
          where: { isActive: true, type: "MAIN_TASK", isRequired: true },
          select: { id: true },
        });
        const readyTeams = await prisma.team.findMany({
          where: { status: "READY_FINAL" },
          include: { completions: { select: { questId: true } } },
        });
        const demoteIds: string[] = [];
        for (const t of readyTeams) {
          const doneIds = new Set(t.completions.map((c) => c.questId));
          const allMainDone =
            requiredMainQuests.length > 0 &&
            requiredMainQuests.every((q) => doneIds.has(q.id));
          const qualifies = requireAllMain
            ? allMainDone
            : t.points >= targetPoints || allMainDone;
          if (!qualifies) demoteIds.push(t.id);
        }
        if (demoteIds.length > 0) {
          await prisma.team.updateMany({
            where: { id: { in: demoteIds } },
            data: { status: "ACTIVE" },
          });
        }
      }

      return NextResponse.json({ ok: true, freeForAllMode: nextVal });
    }

    if (action === "AUTO_ASSIGN_GROUPS") {
      const groupSize = Math.max(2, Math.min(8, Number(body.groupSize) || 4));
      const teams = await prisma.team.findMany({
        orderBy: { createdAt: "asc" },
      });
      const labels = ["GROUP_A", "GROUP_B", "GROUP_C", "GROUP_D", "GROUP_E", "GROUP_F", "GROUP_G", "GROUP_H"];
      await prisma.$transaction(
        teams.map((t, idx) => {
          const groupIdx = Math.floor(idx / groupSize);
          const groupLabel = labels[groupIdx] || `GROUP_${groupIdx + 1}`;
          return prisma.team.update({
            where: { id: t.id },
            data: { group: groupLabel },
          });
        })
      );
      return NextResponse.json({
        ok: true,
        message: `Assigned ${teams.length} teams into groups of ${groupSize}!`,
      });
    }

    if (action === "SET_BROADCAST") {
      const msg = String(body.broadcastMessage || "").trim() || null;
      await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: { broadcastMessage: msg },
        create: { id: "singleton", broadcastMessage: msg },
      });
      return NextResponse.json({ ok: true, broadcastMessage: msg });
    }

    // -------------------------------------------------------------------------
    // DUEL MANAGEMENT (CANCEL / DELETE)
    // -------------------------------------------------------------------------
    if (action === "CANCEL_DUEL") {
      await prisma.teamDuel.update({
        where: { id: body.duelId },
        data: { status: "CANCELLED", resolvedAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    // -------------------------------------------------------------------------
    // DYNAMIC EVENT & CHALLENGE CONFIGURATION
    // -------------------------------------------------------------------------
    if (action === "UPDATE_CONFIG") {
      const config = await prisma.gameConfig.upsert({
        where: { id: "singleton" },
        update: {
          organizationName: String(
            body.organizationName || "Placeholder Organization Name"
          ).trim(),
          eventTitle: String(
            body.eventTitle || "Placeholder Initiation Day Treasure Hunt"
          ).trim(),
          eventSubtitle: String(body.eventSubtitle || "").trim(),
          targetPointsForTreasure: Number(body.targetPointsForTreasure) || 40,
          requireAllMainTasks: Boolean(body.requireAllMainTasks),
          standWinPoints:
            body.standWinPoints !== undefined
              ? Math.max(0, Number(body.standWinPoints) || 0)
              : undefined,
          standLosePoints:
            body.standLosePoints !== undefined
              ? Math.max(0, Number(body.standLosePoints) || 0)
              : undefined,
          bracketFirstPoints:
            body.bracketFirstPoints !== undefined
              ? Math.max(0, Number(body.bracketFirstPoints) || 0)
              : undefined,
          bracketSecondPoints:
            body.bracketSecondPoints !== undefined
              ? Math.max(0, Number(body.bracketSecondPoints) || 0)
              : undefined,
          bracketThirdPoints:
            body.bracketThirdPoints !== undefined
              ? Math.max(0, Number(body.bracketThirdPoints) || 0)
              : undefined,
          bracketFourthPoints:
            body.bracketFourthPoints !== undefined
              ? Math.max(0, Number(body.bracketFourthPoints) || 0)
              : undefined,
          defaultDuelWager: Number(body.defaultDuelWager) || 3,
          duelChallengerWinMultiplier:
            Number(body.duelChallengerWinMultiplier) || 1.0,
          duelChallengerLossPenalty:
            Number(body.duelChallengerLossPenalty) || 1.0,
          duelDefenderWinMultiplier:
            Number(body.duelDefenderWinMultiplier) || 2.0,
          ransomwareDurationSec:
            body.ransomwareDurationSec !== undefined
              ? Math.max(30, Number(body.ransomwareDurationSec) || 300)
              : undefined,
          ransomwareClueCost:
            body.ransomwareClueCost !== undefined
              ? Math.max(0, Number(body.ransomwareClueCost) || 4)
              : undefined,
          ransomwareSuccessDrain:
            body.ransomwareSuccessDrain !== undefined
              ? Math.max(0, Number(body.ransomwareSuccessDrain) || 10)
              : undefined,
          ransomwareFailPenalty:
            body.ransomwareFailPenalty !== undefined
              ? Math.max(0, Number(body.ransomwareFailPenalty) || 8)
              : undefined,
          duelRulesDescription: String(body.duelRulesDescription || "").trim(),
          finalTreasureClue: String(body.finalTreasureClue || "").trim(),
        },
        create: {
          id: "singleton",
          targetPointsForTreasure: Number(body.targetPointsForTreasure) || 45,
        },
      });
      return NextResponse.json({ ok: true, config });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[Admin Dashboard POST Error]", err);
    return NextResponse.json(
      { error: "Failed to execute admin action" },
      { status: 500 }
    );
  }
}
