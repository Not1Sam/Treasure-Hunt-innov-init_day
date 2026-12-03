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

  // 2. Seed dynamic GameConfig with clean placeholders (100% editable in /admin)
  await prisma.gameConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      organizationName: "EMSI Innovation Club (Placeholder)",
      eventTitle: "Initiation Day Treasure Hunt (Placeholder)",
      eventSubtitle: "Complete stations, side quests, and team challenges to unlock the treasure.",
      targetPointsForTreasure: 45,
      requireAllMainTasks: true,
      defaultDuelWager: 3,
      duelChallengerWinMultiplier: 1.0,
      duelChallengerLossPenalty: 1.0,
      duelDefenderWinMultiplier: 2.0,
      duelRulesDescription:
        "Placeholder Challenge Rules: The initiating team must win the duel to earn the wagered progression points. If the initiating team fails, they lose progression points and the defending team wins double progression.",
      finalTreasureClue:
        "Placeholder Final Treasure Clue: Congratulations! Present this screen to the Game Master at [Placeholder Location] to claim the Final Treasure!",
    },
  });

  // 3. Seed placeholder Main Tasks & Side Quests if none exist yet
  const existingQuests = await prisma.quest.count();
  if (existingQuests === 0) {
    await prisma.quest.createMany({
      data: [
        {
          title: "Placeholder Main Task 1",
          description: "Placeholder description for Main Task 1. Edit or replace this inside the Admin Panel.",
          standLocation: "Placeholder Stand Location 1",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 1,
        },
        {
          title: "Placeholder Main Task 2",
          description: "Placeholder description for Main Task 2. Edit or replace this inside the Admin Panel.",
          standLocation: "Placeholder Stand Location 2",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 2,
        },
        {
          title: "Placeholder Main Task 3",
          description: "Placeholder description for Main Task 3. Edit or replace this inside the Admin Panel.",
          standLocation: "Placeholder Stand Location 3",
          type: QuestType.MAIN_TASK,
          basePoints: 15,
          maxAssignees: 2,
          isRequired: true,
          sortOrder: 3,
        },
        {
          title: "Placeholder Side Quest 1",
          description: "Placeholder description for Side Quest 1 (1-2 team members). Edit or replace in the Admin Panel.",
          standLocation: "Placeholder Side Quest Booth A",
          type: QuestType.SIDE_QUEST,
          basePoints: 10,
          maxAssignees: 2,
          isRequired: false,
          sortOrder: 4,
        },
        {
          title: "Placeholder Side Quest 2",
          description: "Placeholder description for Side Quest 2 (1-2 team members). Edit or replace in the Admin Panel.",
          standLocation: "Placeholder Side Quest Booth B",
          type: QuestType.SIDE_QUEST,
          basePoints: 10,
          maxAssignees: 2,
          isRequired: false,
          sortOrder: 5,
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
