import { PrismaClient, Role, QuestType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const gmEmail = (process.env.GAME_MASTER_EMAIL || "president@emsi-edu.ma").toLowerCase();
  const gmPass = process.env.GAME_MASTER_PASSWORD || "ChangeMeBeforeSaturday!";
  const passwordHash = await bcrypt.hash(gmPass, 10);

  // 1. Seed Game Master
  await prisma.user.upsert({
    where: { email: gmEmail },
    update: { role: Role.GAME_MASTER, isVerified: true },
    create: {
      email: gmEmail,
      name: "Club President (Game Master)",
      passwordHash,
      isVerified: true,
      role: Role.GAME_MASTER,
    },
  });

  // 2. Seed sample Staff Member
  const staffHash = await bcrypt.hash("StaffPass2026!", 10);
  await prisma.user.upsert({
    where: { email: "staff1@emsi-edu.ma" },
    update: { role: Role.STAFF, isVerified: true },
    create: {
      email: "staff1@emsi-edu.ma",
      name: "Innovation Staff #1",
      passwordHash: staffHash,
      isVerified: true,
      role: Role.STAFF,
    },
  });

  // 3. Seed singleton GameConfig
  await prisma.gameConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      targetPointsForTreasure: 40,
      requireAllMainTasks: true,
      defaultDuelWager: 3,
      duelChallengerWinMultiplier: 1.0,
      duelChallengerLossPenalty: 1.0,
      duelDefenderWinMultiplier: 2.0,
      finalTreasureClue:
        "ACCESS GRANTED! Head to the Main Amphitheater Podium and present your phone to claim the EMSI Innovation Club Treasure!",
    },
  });

  // 4. Seed initial Main Tasks & Side Quests (if none exist)
  const existingQuests = await prisma.quest.count();
  if (existingQuests === 0) {
    await prisma.quest.createMany({
      data: [
        {
          title: "Task A: Logic & Circuit Stand",
          description: "Solve the hardware logic puzzle at Stand A and get your QR code scanned by the Stand Staff.",
          standLocation: "Stand A — Main Courtyard",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 1,
        },
        {
          title: "Task B: Structural Bridge Challenge",
          description: "Complete the engineering stability test at Stand B and show your QR code to the Staff.",
          standLocation: "Stand B — Lab Hallway",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 2,
        },
        {
          title: "Task C: Innovation Pitch Sprint",
          description: "Deliver a 60-second solution pitch at Stand C to earn your station validation scan.",
          standLocation: "Stand C — Club Room",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 3,
        },
        {
          title: "Side Quest 1: Speed Riddle Run",
          description: "Send 1 or 2 members to the Side Quest booth to crack the encrypted riddle for bonus progression!",
          standLocation: "Side Booth — Library Entrance",
          type: QuestType.SIDE_QUEST,
          basePoints: 10,
          maxAssignees: 2,
          isRequired: false,
          sortOrder: 4,
        },
      ],
    });
  }

  console.log("Seed completed successfully! Game Master:", gmEmail);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
