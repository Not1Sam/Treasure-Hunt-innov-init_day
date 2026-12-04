import { PrismaClient, Role, QuestType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminUser = (process.env.ADMIN_USERNAME || "emsi_president").trim();
  const adminPass = process.env.ADMIN_PASSWORD || "ChangeMeInEnv!";
  const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || "emsi-edu.ma";
  const adminEmail = adminUser.includes("@")
    ? adminUser.toLowerCase()
    : `${adminUser.toLowerCase()}@${allowedDomain}`;

  const passwordHash = await bcrypt.hash(adminPass, 10);

  // 1. Seed Game Master / Admin User from ENV credentials
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.GAME_MASTER,
      isVerified: true,
      passwordHash,
    },
    create: {
      email: adminEmail,
      name: "Game Master (Admin)",
      passwordHash,
      isVerified: true,
      role: Role.GAME_MASTER,
    },
  });

  // 2. Seed dynamic GameConfig
  await prisma.gameConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      organizationName: "EMSI Innovation Club — SMARTiLab",
      eventTitle: "RI Discovery Day — Treasure Hunt",
      eventSubtitle: "Compete at stands, survive hacks, and reach 40 PTS to unlock the Secret Treasure.",
      targetPointsForTreasure: 40,
      requireAllMainTasks: false,
      ransomwareFailPenalty: 5,
      defaultDuelWager: 3,
      duelChallengerWinMultiplier: 1.0,
      duelChallengerLossPenalty: 1.0,
      duelDefenderWinMultiplier: 2.0,
      duelRulesDescription:
        "Win a stand challenge for +15 pts, or earn +5 pts for participating.",
      finalTreasureClue:
        "Congratulations! You completed all 3 Secret Treasure QR clues!",
    },
  });

  // 3. Seed the 4 RI Discovery Day Stand Activities if none exist yet
  const existingQuests = await prisma.quest.count();
  if (existingQuests === 0) {
    await prisma.quest.createMany({
      data: [
        {
          title: "House of Cards",
          description: "Build the tallest/strongest card structure. Winner: +15 pts, Loser: +5 pts.",
          standLocation: "Stand 1",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 1,
        },
        {
          title: "Grand Sudoku Challenge",
          description: "Solve the Grand Sudoku fastest. Winner: +15 pts, Loser: +5 pts.",
          standLocation: "Stand 2",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 2,
        },
        {
          title: "Marble Aim",
          description: "Precision marble target challenge. Winner: +15 pts, Loser: +5 pts.",
          standLocation: "Stand 3",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 3,
        },
        {
          title: "Cup Castle",
          description: "Speed-stack and build the Cup Castle. Winner: +15 pts, Loser: +5 pts.",
          standLocation: "Stand 4",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 4,
        },
      ],
    });
  }

  const defaultWords = [
    { word: "SMARTILAB", category: "Lab" },
    { word: "INNOVATION", category: "Club" },
    { word: "ARDUINO", category: "Hardware" },
    { word: "DISCOVERY", category: "Event" },
    { word: "ROBOTICS", category: "Pole" },
    { word: "CYBERSECURITY", category: "Pole" },
  ];
  for (const w of defaultWords) {
    await prisma.ransomwareWord.upsert({
      where: { word: w.word },
      update: {},
      create: w,
    });
  }

  console.log("Database seeded with .env Admin credentials and placeholder tasks.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
