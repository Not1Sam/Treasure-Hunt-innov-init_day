"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Trophy,
  Plus,
  CheckCircle2,
  Shield,
  QrCode,
  RefreshCw,
  Settings,
} from "lucide-react";

export default function GameMasterPCDashboard() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // New Quest form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [standLocation, setStandLocation] = useState("");
  const [type, setType] = useState<"MAIN_TASK" | "SIDE_QUEST">("MAIN_TASK");
  const [basePoints, setBasePoints] = useState(15);
  const [maxAssignees, setMaxAssignees] = useState(2);

  // Game Config form
  const [targetPoints, setTargetPoints] = useState(40);
  const [requireAllMain, setRequireAllMain] = useState(true);
  const [defaultWager, setDefaultWager] = useState(3);
  const [defenderMultiplier, setDefenderMultiplier] = useState(2.0);
  const [treasureClue, setTreasureClue] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [meRes, dashRes] = await Promise.all([
        fetch("/api/me/state", { cache: "no-store" }),
        fetch("/api/admin/dashboard", { cache: "no-store" }),
      ]);
      const meJson = await meRes.json();
      setMe(meJson);
      if (dashRes.ok) {
        const dashJson = await dashRes.json();
        setData(dashJson);
        if (dashJson.config) {
          setTargetPoints(dashJson.config.targetPointsForTreasure);
          setRequireAllMain(dashJson.config.requireAllMainTasks);
          setDefaultWager(dashJson.config.defaultDuelWager);
          setDefenderMultiplier(dashJson.config.duelDefenderWinMultiplier);
          setTreasureClue(dashJson.config.finalTreasureClue);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const timer = setInterval(fetchAll, 4000);
    return () => clearInterval(timer);
  }, [fetchAll]);

  async function handleCreateQuest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_QUEST",
        title,
        description,
        standLocation,
        type,
        basePoints,
        maxAssignees,
      }),
    });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setStandLocation("");
      setStatusMsg("Quest created!");
      await fetchAll();
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_CONFIG",
        targetPointsForTreasure: targetPoints,
        requireAllMainTasks: requireAllMain,
        defaultDuelWager: defaultWager,
        duelChallengerWinMultiplier: 1.0,
        duelChallengerLossPenalty: 1.0,
        duelDefenderWinMultiplier: defenderMultiplier,
        finalTreasureClue: treasureClue,
      }),
    });
    if (res.ok) {
      setStatusMsg("Game settings saved!");
      await fetchAll();
    }
  }

  async function handleVerifyUser(userId: string) {
    await fetch("/api/admin/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VERIFY_USER", userId }),
    });
    await fetchAll();
  }

  async function handleRoleChange(userId: string, role: string) {
    await fetch("/api/admin/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_USER_ROLE", userId, role }),
    });
    await fetchAll();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground font-bold">
        Loading Game Master PC Command Center...
      </div>
    );
  }

  const user = me?.user;
  if (!user || (user.role !== "GAME_MASTER" && user.role !== "STAFF")) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center space-y-4 bg-background text-foreground">
        <h1 className="text-2xl font-extrabold">
          PC Command Center — Staff Only
        </h1>
        <p className="text-sm text-muted-foreground max-w-md">
          This desktop dashboard is restricted to the Game Master and Club
          Staff. Regular participants must use the mobile app.
        </p>
        <Link
          href="/"
          className="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
        >
          Go to Mobile App
        </Link>
      </div>
    );
  }

  const teams = data?.teams || [];
  const users = data?.users || [];
  const quests = data?.quests || [];

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Top Desktop Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <span>EMSI Innovation Club • Initiation Day PC View</span>
            <span className="px-2 py-0.5 rounded-md bg-card border border-border font-mono text-[11px]">
              {process.env.NEXT_PUBLIC_APP_VERSION || "v1"}
            </span>
          </span>
          <h1 className="text-3xl font-black tracking-tight mt-1">
            Game Master Command Center
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAll}
            className="px-4 py-2.5 rounded-xl border border-border text-xs font-bold flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <Link
            href="/staff"
            className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-2"
          >
            <QrCode className="w-4 h-4" /> Open QR Scanner
          </Link>
        </div>
      </header>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-card border border-primary text-xs font-bold">
          {statusMsg}
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border">
          <span className="text-xs text-muted-foreground font-bold uppercase">
            Total Registered
          </span>
          <div className="text-3xl font-black mt-1">{users.length}</div>
        </div>
        <div className="p-5 rounded-2xl bg-card border border-border">
          <span className="text-xs text-muted-foreground font-bold uppercase">
            Active Teams
          </span>
          <div className="text-3xl font-black mt-1">{teams.length}</div>
        </div>
        <div className="p-5 rounded-2xl bg-card border border-border">
          <span className="text-xs text-muted-foreground font-bold uppercase">
            Tasks & Side Quests
          </span>
          <div className="text-3xl font-black mt-1">{quests.length}</div>
        </div>
        <div className="p-5 rounded-2xl bg-card border border-border">
          <span className="text-xs text-muted-foreground font-bold uppercase">
            Treasure Winners
          </span>
          <div className="text-3xl font-black mt-1">
            {teams.filter((t: any) => t.status === "COMPLETED").length}
          </div>
        </div>
      </div>

      {/* Live Teams Leaderboard & Progression Matrix */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Trophy className="w-5 h-5" /> Live Team Progression & Leaderboard
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((t: any) => {
            const leader = t.members.find((m: any) => m.id === t.leaderId);
            return (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-card border border-border space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-muted">
                      {t.status}
                    </span>
                    <h3 className="text-lg font-black mt-1">{t.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      Leader: <strong>{leader?.name || "Voting..."}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black">{t.points}</span>
                    <span className="text-[10px] font-bold text-muted-foreground block">
                      POINTS
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="font-bold text-muted-foreground">
                    Members ({t.members.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {t.members.map((m: any) => (
                      <span
                        key={m.id}
                        className="px-2 py-0.5 rounded-md bg-background border border-border text-[11px] font-semibold"
                      >
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-border text-xs text-muted-foreground">
                  Completed Stands ({t.completions.length}):{" "}
                  {t.completions.map((c: any) => c.quest.title).join(", ") ||
                    "None yet"}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Column Admin Controls: Add Quests + Configure PvP Wagering Rules */}
      {user.role === "GAME_MASTER" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add Main Task / Side Quest */}
          <form
            onSubmit={handleCreateQuest}
            className="p-6 rounded-2xl bg-card border border-border space-y-4"
          >
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Plus className="w-5 h-5" /> Add Main Task Stand or Side Quest
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Activity Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                >
                  <option value="MAIN_TASK">Main Task Stand</option>
                  <option value="SIDE_QUEST">Side Quest (1-2 Members)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Points Awarded
                </label>
                <input
                  type="number"
                  value={basePoints}
                  onChange={(e) => setBasePoints(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Task D: Robotics Maze"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Stand Location & Instructions
              </label>
              <input
                type="text"
                placeholder="e.g. Stand D — Building B Room 204"
                value={standLocation}
                onChange={(e) => setStandLocation(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs mb-2"
              />
              <textarea
                rows={2}
                placeholder="Describe what the participant must do at this stand..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
            >
              Add Activity to Hunt
            </button>
          </form>

          {/* Configure Progression & Team-vs-Team Duel Rules */}
          <form
            onSubmit={handleSaveConfig}
            className="p-6 rounded-2xl bg-card border border-border space-y-4"
          >
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Settings className="w-5 h-5" /> Progression & PvP Challenge Rules
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Target Treasure PTS
                </label>
                <input
                  type="number"
                  value={targetPoints}
                  onChange={(e) => setTargetPoints(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Default PvP Wager
                </label>
                <input
                  type="number"
                  value={defaultWager}
                  onChange={(e) => setDefaultWager(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Defender Win Multiplier
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={defenderMultiplier}
                  onChange={(e) =>
                    setDefenderMultiplier(Number(e.target.value))
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Final Treasure Clue (Revealed when Game Master scans Master Team
                QR)
              </label>
              <textarea
                rows={2}
                value={treasureClue}
                onChange={(e) => setTreasureClue(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
            >
              Save Hunt Rules
            </button>
          </form>
        </div>
      )}

      {/* User Directory & Instant Verification / Role Assignment Table */}
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Users className="w-5 h-5" /> Participants & Staff Roster (
          {users.length})
        </h2>
        <div className="rounded-2xl border border-border overflow-x-auto bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-muted-foreground uppercase">
              <tr>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">EMSI Email</th>
                <th className="p-3.5">Verified</th>
                <th className="p-3.5">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u: any) => (
                <tr key={u.id}>
                  <td className="p-3.5 font-bold">{u.name}</td>
                  <td className="p-3.5 text-muted-foreground">{u.email}</td>
                  <td className="p-3.5">
                    {u.isVerified ? (
                      <span className="inline-flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </span>
                    ) : (
                      <button
                        onClick={() => handleVerifyUser(u.id)}
                        className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-bold"
                      >
                        Instant Verify
                      </button>
                    )}
                  </td>
                  <td className="p-3.5">
                    {user.role === "GAME_MASTER" ? (
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-background border border-border font-bold"
                      >
                        <option value="PARTICIPANT">PARTICIPANT</option>
                        <option value="STAFF">STAFF</option>
                        <option value="GAME_MASTER">GAME_MASTER</option>
                      </select>
                    ) : (
                      <span className="font-bold">{u.role}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
