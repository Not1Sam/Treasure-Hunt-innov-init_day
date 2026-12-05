"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Users,
  Trophy,
  Plus,
  CheckCircle2,
  QrCode,
  RefreshCw,
  Settings,
  Lock,
  Trash2,
  Swords,
  Compass,
  LogOut,
  Pencil,
  Dices,
  ExternalLink,
  Download,
} from "lucide-react";

type AdminTab = "TEAMS" | "QUESTS" | "TREASURE" | "DUELS_CONFIG" | "USERS";

export default function GameMasterPCDashboard() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("TEAMS");

  // Built-in .env Admin Login Gate state
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [selectedCypherQuest, setSelectedCypherQuest] = useState<any>(null);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Create Team form
  const [newTeamName, setNewTeamName] = useState("");

  // Create Staff form
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");

  // New Quest form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [standLocation, setStandLocation] = useState("");
  const [cypherText, setCypherText] = useState("");
  const [cypherAnswer, setCypherAnswer] = useState("");
  const [type, setType] = useState<"MAIN_TASK" | "SIDE_QUEST">("MAIN_TASK");
  const [basePoints, setBasePoints] = useState(15);
  const [maxAssignees, setMaxAssignees] = useState(2);
  const [editingQuest, setEditingQuest] = useState<any>(null);

  // Final Treasure Hunt Chain form
  const [treasureTitle, setTreasureTitle] = useState("");
  const [treasureRiddle, setTreasureRiddle] = useState("");
  const [treasureAnswer, setTreasureAnswer] = useState("");
  const [treasureLocationHint, setTreasureLocationHint] = useState("");
  const [treasureOrder, setTreasureOrder] = useState(1);
  const [selectedTreasureStep, setSelectedTreasureStep] = useState<any>(null);
  const [editingTreasureStep, setEditingTreasureStep] = useState<any>(null);

  // Campus Troll / Easter Egg / Hidden Envelope QRs
  const [eggTitle, setEggTitle] = useState("");
  const [eggMessage, setEggMessage] = useState("");
  const [eggLocation, setEggLocation] = useState("");
  const [eggBonusPoints, setEggBonusPoints] = useState(0);
  const [eggMaxClaims, setEggMaxClaims] = useState(0);
  const [selectedEgg, setSelectedEgg] = useState<any>(null);
  const [editingEgg, setEditingEgg] = useState<any>(null);

  // Dynamic Event & Challenge Config form (100% Placeholder-driven)
  const [organizationName, setOrganizationName] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventSubtitle, setEventSubtitle] = useState("");
  const [targetPoints, setTargetPoints] = useState(40);
  const [requireAllMain, setRequireAllMain] = useState(false);
  const [standWinPoints, setStandWinPoints] = useState(15);
  const [standLosePoints, setStandLosePoints] = useState(5);
  const [bracketFirstPoints, setBracketFirstPoints] = useState(15);
  const [bracketSecondPoints, setBracketSecondPoints] = useState(10);
  const [bracketThirdPoints, setBracketThirdPoints] = useState(5);
  const [bracketFourthPoints, setBracketFourthPoints] = useState(0);
  const [defaultWager, setDefaultWager] = useState(3);
  const [challengerWinMult, setChallengerWinMult] = useState(1.0);
  const [challengerLossMult, setChallengerLossMult] = useState(1.0);
  const [defenderMultiplier, setDefenderMultiplier] = useState(2.0);
  const [duelRulesDescription, setDuelRulesDescription] = useState("");
  const [treasureClue, setTreasureClue] = useState("");

  // Live Broadcast & Ransomware Word Pool state
  const [broadcastInput, setBroadcastInput] = useState("");
  const [newRansomWord, setNewRansomWord] = useState("");
  const [newRansomCategory, setNewRansomCategory] = useState("Club");
  const [editingRansomWord, setEditingRansomWord] = useState<{
    id: string;
    word: string;
    category: string;
  } | null>(null);
  const [ransomDurationSec, setRansomDurationSec] = useState(300);
  const [ransomClueCost, setRansomClueCost] = useState(4);
  const [ransomSuccessDrain, setRansomSuccessDrain] = useState(10);
  const [ransomFailPenalty, setRansomFailPenalty] = useState(8);

  const [statusMsg, setStatusMsg] = useState("");
  const [acknowledgedWinnerIds, setAcknowledgedWinnerIds] = useState<string[]>([]);

  const fetchAll = useCallback(async () => {
    try {
      const meRes = await fetch("/api/me/state", { cache: "no-store" });
      const meJson = await meRes.json();
      setMe(meJson);

      if (
        meJson?.authenticated &&
        (meJson?.user?.role === "GAME_MASTER" ||
          meJson?.user?.role === "STAFF")
      ) {
        const dashRes = await fetch("/api/admin/dashboard", {
          cache: "no-store",
        });
        if (dashRes.ok) {
          const dashJson = await dashRes.json();
          setData(dashJson);
          if (dashJson.config) {
            setOrganizationName(dashJson.config.organizationName || "");
            setEventTitle(dashJson.config.eventTitle || "");
            setEventSubtitle(dashJson.config.eventSubtitle || "");
            setTargetPoints(dashJson.config.targetPointsForTreasure ?? 40);
            setRequireAllMain(Boolean(dashJson.config.requireAllMainTasks));
            setStandWinPoints(dashJson.config.standWinPoints ?? 15);
            setStandLosePoints(dashJson.config.standLosePoints ?? 5);
            setBracketFirstPoints(dashJson.config.bracketFirstPoints ?? 15);
            setBracketSecondPoints(dashJson.config.bracketSecondPoints ?? 10);
            setBracketThirdPoints(dashJson.config.bracketThirdPoints ?? 5);
            setBracketFourthPoints(dashJson.config.bracketFourthPoints ?? 0);
            setDefaultWager(dashJson.config.defaultDuelWager ?? 3);
            setChallengerWinMult(
              dashJson.config.duelChallengerWinMultiplier ?? 1.0
            );
            setChallengerLossMult(
              dashJson.config.duelChallengerLossPenalty ?? 1.0
            );
            setDefenderMultiplier(
              dashJson.config.duelDefenderWinMultiplier ?? 2.0
            );
            setDuelRulesDescription(
              dashJson.config.duelRulesDescription || ""
            );
            setTreasureClue(dashJson.config.finalTreasureClue || "");
            setRansomDurationSec(dashJson.config.ransomwareDurationSec ?? 300);
            setRansomClueCost(dashJson.config.ransomwareClueCost ?? 4);
            setRansomSuccessDrain(dashJson.config.ransomwareSuccessDrain ?? 10);
            setRansomFailPenalty(dashJson.config.ransomwareFailPenalty ?? 8);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ri_admin_ack_winners");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setAcknowledgedWinnerIds(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (me?.user?.role !== "GAME_MASTER") return;
    const timer = setInterval(fetchAll, 5000);
    return () => clearInterval(timer);
  }, [fetchAll, me?.user?.role]);

  const unackWinners = (data?.teams || []).filter(
    (t: any) =>
      t.status === "COMPLETED" && !acknowledgedWinnerIds.includes(t.id)
  );

  useEffect(() => {
    if (unackWinners.length === 0) return;
    const pulse = () => {
      try {
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([300, 150, 300, 150, 500]);
        }
      } catch {}
    };
    pulse();
    const id = setInterval(pulse, 2000);
    return () => {
      clearInterval(id);
      try {
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate(0);
        }
      } catch {}
    };
  }, [unackWinners.length]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: adminUsername,
          password: adminPassword,
        }),
      });
      const resJson = await res.json();
      if (!res.ok) {
        setAuthError(resJson.error || "Invalid credentials.");
      } else {
        setAdminPassword("");
        await fetchAll();
      }
    } catch {
      setAuthError("Network error.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function adminAction(payload: any, msg?: string) {
    setStatusMsg("");
    const res = await fetch("/api/admin/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      if (msg) setStatusMsg(msg);
      await fetchAll();
    }
  }

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_TEAM",
        teamName: newTeamName,
      }),
    });
    setNewTeamName("");
    setStatusMsg("Team created!");
    await fetchAll();
  }

  async function handleCreateQuest(e: React.FormEvent) {
    e.preventDefault();
    await adminAction(
      {
        action: "CREATE_QUEST",
        title,
        description,
        standLocation,
        cypherText,
        cypherAnswer,
        type,
        basePoints,
        maxAssignees,
      },
      "Activity added to hunt & Paper Cypher QR auto-generated!"
    );
    setTitle("");
    setDescription("");
    setStandLocation("");
    setCypherText("");
    setCypherAnswer("");
  }

  async function handleCreateTreasureStep(e: React.FormEvent) {
    e.preventDefault();
    await adminAction(
      {
        action: "CREATE_TREASURE_STEP",
        stepOrder: treasureOrder,
        title: treasureTitle,
        riddleText: treasureRiddle,
        cypherAnswer: treasureAnswer,
        irlLocationHint: treasureLocationHint,
      },
      "Treasure Hunt clue added & IRL QR code auto-generated!"
    );
    setTreasureTitle("");
    setTreasureRiddle("");
    setTreasureAnswer("");
    setTreasureLocationHint("");
    setTreasureOrder((prev) => prev + 1);
  }

  function startEditTreasureStep(s: any) {
    setEditingTreasureStep({
      id: s.id,
      title: s.title || "",
      riddleText: s.riddleText || "",
      cypherAnswer: s.cypherAnswer || "",
      irlLocationHint: s.irlLocationHint || "",
      stepOrder: s.stepOrder ?? 1,
    });
  }

  async function handleSaveTreasureStepEdit() {
    if (!editingTreasureStep) return;
    const stepTitle = editingTreasureStep.title;
    await adminAction(
      {
        action: "UPDATE_TREASURE_STEP",
        stepId: editingTreasureStep.id,
        title: stepTitle,
        riddleText: editingTreasureStep.riddleText,
        cypherAnswer: editingTreasureStep.cypherAnswer,
        irlLocationHint: editingTreasureStep.irlLocationHint,
        stepOrder: Number(editingTreasureStep.stepOrder) || undefined,
      },
      `Updated "${stepTitle}"`
    );
    setEditingTreasureStep(null);
  }

  async function handleSaveQuestEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingQuest) return;
    await adminAction(
      {
        action: "UPDATE_QUEST",
        questId: editingQuest.id,
        title: editingQuest.title,
        description: editingQuest.description,
        standLocation: editingQuest.standLocation,
        type: editingQuest.type,
        basePoints: Number(editingQuest.basePoints) || 15,
        maxAssignees: Number(editingQuest.maxAssignees) || 2,
        isRequired: Boolean(editingQuest.isRequired),
        isActive: Boolean(editingQuest.isActive),
      },
      `Updated "${editingQuest.title}"`
    );
    setEditingQuest(null);
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    await adminAction(
      {
        action: "UPDATE_CONFIG",
        organizationName,
        eventTitle,
        eventSubtitle,
        targetPointsForTreasure: targetPoints,
        requireAllMainTasks: requireAllMain,
        standWinPoints,
        standLosePoints,
        bracketFirstPoints,
        bracketSecondPoints,
        bracketThirdPoints,
        bracketFourthPoints,
        defaultDuelWager: defaultWager,
        duelChallengerWinMultiplier: challengerWinMult,
        duelChallengerLossPenalty: challengerLossMult,
        duelDefenderWinMultiplier: defenderMultiplier,
        ransomwareDurationSec: ransomDurationSec,
        ransomwareClueCost: ransomClueCost,
        ransomwareSuccessDrain: ransomSuccessDrain,
        ransomwareFailPenalty: ransomFailPenalty,
        duelRulesDescription,
        finalTreasureClue: treasureClue,
      },
      "Event & Challenge configuration saved!"
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground font-bold">
        Loading Admin Command Center...
      </div>
    );
  }

  const user = me?.user;

  // ===========================================================================
  // DEDICATED .ENV ADMIN CREDENTIALS LOGIN GATE
  // ===========================================================================
  if (!user || user.role !== "GAME_MASTER") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md w-full p-8 rounded-3xl bg-card border border-border space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Admin Access
            </span>
            <h1 className="text-2xl font-black">Admin Command Center</h1>
            <p className="text-xs text-muted-foreground">
              Sign in with your <code className="font-mono">ADMIN_USERNAME</code>{" "}
              and <code className="font-mono">ADMIN_PASSWORD</code> configured in{" "}
              <code className="font-mono">.env</code>.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Admin Username
              </label>
              <input
                type="text"
                required
                placeholder="ADMIN_USERNAME from .env"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                className="w-full mt-1.5 px-4 py-3 rounded-xl bg-background border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Admin Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full mt-1.5 px-4 py-3 rounded-xl bg-background border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl border border-foreground bg-background text-xs font-bold text-center">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold uppercase tracking-wider"
            >
              {authLoading ? "Verifying .env Credentials..." : "Unlock Admin Panel"}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-border">
            <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_GROUP_TOURNAMENT_MODE" },
                data?.config?.groupTournamentMode
                  ? "Switched to Standard 1v1 Mode (Winner +15 / Loser +5)."
                  : "Switched to 4-Team Group Bracket Mode (1st +15 / 2nd +10 / 3rd +5 / 4th +0)!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.groupTournamentMode
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border"
            }`}
          >
            Group Bracket (4/grp):{" "}
            {data?.config?.groupTournamentMode
              ? `ON (${data?.config?.bracketFirstPoints ?? 15}/${data?.config?.bracketSecondPoints ?? 10}/${data?.config?.bracketThirdPoints ?? 5}/${data?.config?.bracketFourthPoints ?? 0})`
              : `OFF (${data?.config?.standWinPoints ?? 15}/${data?.config?.standLosePoints ?? 5})`}
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_FREE_FOR_ALL" },
                data?.config?.freeForAllMode
                  ? "Free-for-All OFF — teams below target points returned to ACTIVE."
                  : "FREE-FOR-ALL ON! All active teams received Clue #1 and are eligible to win!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.freeForAllMode
                ? "bg-amber-400 text-amber-950 border-amber-300 shadow-lg shadow-amber-400/20"
                : "bg-background text-foreground border-border"
            }`}
          >
            Free-for-All:{" "}
            {data?.config?.freeForAllMode ? "ON (All Eligible!)" : "OFF"}
          </button>
          <Link
              href="/"
              className="text-xs text-muted-foreground hover:text-foreground font-semibold"
            >
              ← Return to Participant Mobile App
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const teams = data?.teams || [];
  const users = data?.users || [];
  const quests = data?.quests || [];
  const duels = data?.duels || [];

  function acknowledgeWinner(teamId: string) {
    setAcknowledgedWinnerIds((prev) => {
      const next = prev.includes(teamId) ? prev : [...prev, teamId];
      try {
        localStorage.setItem("ri_admin_ack_winners", JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(0);
      }
    } catch {}
  }

  function downloadQrAsPng(containerId: string, rawName: string) {
    const svg = document.querySelector(`#${containerId} svg`);
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 1024;
      const pad = 64;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        const safe = rawName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        a.href = pngUrl;
        a.download = `${safe || "qr-code"}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setStatusMsg(`Downloaded ${a.download}`);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-3 sm:p-6 md:p-10 space-y-5 sm:space-y-8 max-w-7xl mx-auto overflow-x-hidden">
      {unackWinners.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 border-2 border-yellow-100 shadow-2xl space-y-5 text-center animate-in fade-in zoom-in-95">
            <div className="w-16 h-16 rounded-2xl bg-amber-950 text-yellow-300 mx-auto flex items-center justify-center shadow-lg">
              <Trophy className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-950 text-yellow-300 text-[10px] font-black uppercase tracking-widest">
                Golden Ticket Claimed!
              </span>
              <h2 className="text-2xl font-black tracking-tight pt-1">
                Team {unackWinners[0].name} Won!
              </h2>
              <p className="text-sm font-bold text-amber-950/90">
                Finished with <strong>{unackWinners[0].points} PTS</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => acknowledgeWinner(unackWinners[0].id)}
              className="w-full py-3.5 rounded-2xl bg-amber-950 text-yellow-300 text-sm font-black uppercase tracking-wider shadow-lg active:scale-95 transition"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
      {/* Top Responsive Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-border">
        <div className="min-w-0">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <span className="truncate">{organizationName || "Placeholder Organization"}</span>
          </span>
          <h1 className="text-xl sm:text-3xl font-black tracking-tight mt-1">
            Game Master Admin Command Center
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchAll}
            className="px-3 py-2 rounded-xl border border-border text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_GROUP_TOURNAMENT_MODE" },
                data?.config?.groupTournamentMode
                  ? "Switched to Standard 1v1 Mode (Winner +15 / Loser +5)."
                  : "Switched to 4-Team Group Bracket Mode (1st +15 / 2nd +10 / 3rd +5 / 4th +0)!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.groupTournamentMode
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border"
            }`}
          >
            Group Bracket (4/grp):{" "}
            {data?.config?.groupTournamentMode
              ? `ON (${data?.config?.bracketFirstPoints ?? 15}/${data?.config?.bracketSecondPoints ?? 10}/${data?.config?.bracketThirdPoints ?? 5}/${data?.config?.bracketFourthPoints ?? 0})`
              : `OFF (${data?.config?.standWinPoints ?? 15}/${data?.config?.standLosePoints ?? 5})`}
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_FREE_FOR_ALL" },
                data?.config?.freeForAllMode
                  ? "Free-for-All OFF — teams below target points returned to ACTIVE."
                  : "FREE-FOR-ALL ON! All active teams received Clue #1 and are eligible to win!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.freeForAllMode
                ? "bg-amber-400 text-amber-950 border-amber-300 shadow-lg shadow-amber-400/20"
                : "bg-background text-foreground border-border"
            }`}
          >
            Free-for-All:{" "}
            {data?.config?.freeForAllMode ? "ON (All Eligible!)" : "OFF"}
          </button>
          <Link
            href="/leaderboard"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold flex items-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Scoreboard <ExternalLink className="w-3 h-3 opacity-60" />
          </Link>
          <Link
            href="/roulette"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold flex items-center gap-1.5"
          >
            <Dices className="w-3.5 h-3.5 text-emerald-400" /> Roulette <ExternalLink className="w-3 h-3 opacity-60" />
          </Link>
          <Link
            href="/staff"
            className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" /> Staff Portal
          </Link>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              await fetchAll();
            }}
            className="px-3 py-2 rounded-xl border border-border text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Lock Admin
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-card border-2 border-primary text-xs font-bold flex items-center justify-between">
          <span>{statusMsg}</span>
          <button
            onClick={() => setStatusMsg("")}
            className="underline text-muted-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-card border border-border">
          <span className="text-[10px] sm:text-xs text-muted-foreground font-bold uppercase">
            Total Users
          </span>
          <div className="text-2xl sm:text-3xl font-black mt-1">{users.length}</div>
        </div>
        <div className="p-3.5 sm:p-5 rounded-2xl bg-card border border-border">
          <span className="text-[10px] sm:text-xs text-muted-foreground font-bold uppercase">
            Active Teams
          </span>
          <div className="text-2xl sm:text-3xl font-black mt-1">{teams.length}</div>
        </div>
        <div className="p-3.5 sm:p-5 rounded-2xl bg-card border border-border">
          <span className="text-[10px] sm:text-xs text-muted-foreground font-bold uppercase">
            Activities / Stands
          </span>
          <div className="text-2xl sm:text-3xl font-black mt-1">{quests.length}</div>
        </div>
        <div className="p-3.5 sm:p-5 rounded-2xl bg-card border border-border">
          <span className="text-[10px] sm:text-xs text-muted-foreground font-bold uppercase">
            Treasure Winners
          </span>
          <div className="text-2xl sm:text-3xl font-black mt-1">
            {teams.filter((t: any) => t.status === "COMPLETED").length}
          </div>
        </div>
      </div>

      {/* Live Event Controls Bar */}
      <div className="p-4 rounded-2xl bg-card border border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_GAME_STARTED" },
                data?.config?.gameStarted
                  ? "Switched Leaderboard back to Pre-Game Assembly Lobby."
                  : "GAME STARTED! Live Leaderboard & Hunt are now active!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.gameStarted
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-primary"
            }`}
          >
            {data?.config?.gameStarted
              ? "Game: LIVE (Started)"
              : "Start Game (Pre-Game Lobby)"}
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_FINAL_RELEASE" },
                data?.config?.finalTreasureReleased
                  ? "Final Treasure Clue LOCKED."
                  : "Final Treasure Clue RELEASED to all qualified teams!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.finalTreasureReleased
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border"
            }`}
          >
            Final Treasure Clue:{" "}
            {data?.config?.finalTreasureReleased ? "RELEASED" : "LOCKED"}
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_GROUP_TOURNAMENT_MODE" },
                data?.config?.groupTournamentMode
                  ? "Switched to Standard 1v1 Mode (Winner +15 / Loser +5)."
                  : "Switched to 4-Team Group Bracket Mode (1st +15 / 2nd +10 / 3rd +5 / 4th +0)!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.groupTournamentMode
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-foreground border-border"
            }`}
          >
            Group Bracket (4/grp):{" "}
            {data?.config?.groupTournamentMode
              ? `ON (${data?.config?.bracketFirstPoints ?? 15}/${data?.config?.bracketSecondPoints ?? 10}/${data?.config?.bracketThirdPoints ?? 5}/${data?.config?.bracketFourthPoints ?? 0})`
              : `OFF (${data?.config?.standWinPoints ?? 15}/${data?.config?.standLosePoints ?? 5})`}
          </button>
          <button
            onClick={() =>
              adminAction(
                { action: "TOGGLE_FREE_FOR_ALL" },
                data?.config?.freeForAllMode
                  ? "Free-for-All OFF — teams below target points returned to ACTIVE."
                  : "FREE-FOR-ALL ON! All active teams received Clue #1 and are eligible to win!"
              )
            }
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border ${
              data?.config?.freeForAllMode
                ? "bg-amber-400 text-amber-950 border-amber-300 shadow-lg shadow-amber-400/20"
                : "bg-background text-foreground border-border"
            }`}
          >
            Free-for-All:{" "}
            {data?.config?.freeForAllMode ? "ON (All Eligible!)" : "OFF"}
          </button>
          <Link
            href="/leaderboard"
            target="_blank"
            className="px-4 py-2 rounded-xl border border-border bg-background text-xs font-extrabold hover:bg-muted"
          >
            Open Projector Leaderboard &rarr;
          </Link>
          <Link
            href="/roulette"
            target="_blank"
            className="px-4 py-2 rounded-xl border border-primary bg-background text-xs font-extrabold hover:bg-primary hover:text-primary-foreground transition"
          >
            Open Team Roulette &rarr;
          </Link>
        </div>

        <div className="flex flex-1 w-full sm:min-w-[260px] max-w-xl items-center gap-2">
          <input
            type="text"
            value={broadcastInput}
            onChange={(e) => setBroadcastInput(e.target.value)}
            placeholder={
              data?.config?.broadcastMessage ||
              "Broadcast live alert to all phones (e.g. 2x pts at Robotics!)"
            }
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-background border border-border text-xs"
          />
          <button
            onClick={() =>
              adminAction(
                { action: "SET_BROADCAST", broadcastMessage: broadcastInput },
                broadcastInput.trim()
                  ? "Broadcast sent to all phones!"
                  : "Broadcast cleared."
              )
            }
            className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold shrink-0"
          >
            {broadcastInput.trim() ? "Send" : "Clear"}
          </button>
        </div>
      </div>

      {/* Navigation Tabs (Horizontally scrollable on mobile, wrapping on desktop) */}
      <div className="flex overflow-x-auto sm:flex-wrap gap-2 border-b border-border pb-3 -mx-3 px-3 sm:mx-0 sm:px-0">
        <button
          onClick={() => setActiveTab("TEAMS")}
          className={`shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
            activeTab === "TEAMS"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <Trophy className="w-4 h-4" /> Teams ({teams.length})
        </button>
        <button
          onClick={() => setActiveTab("QUESTS")}
          className={`shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
            activeTab === "QUESTS"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <Compass className="w-4 h-4" /> Activities ({quests.length})
        </button>
        <button
          onClick={() => setActiveTab("TREASURE")}
          className={`shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
            activeTab === "TREASURE"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <QrCode className="w-4 h-4" /> Treasure &amp; QRs (
          {(data?.treasureSteps?.length || 0) + (data?.easterEggs?.length || 0)})
        </button>
        <button
          onClick={() => setActiveTab("DUELS_CONFIG")}
          className={`shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
            activeTab === "DUELS_CONFIG"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <Swords className="w-4 h-4" /> Points &amp; Settings
        </button>
        <button
          onClick={() => setActiveTab("USERS")}
          className={`shrink-0 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
            activeTab === "USERS"
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-border text-muted-foreground"
          }`}
        >
          <Users className="w-4 h-4" /> Users & Roles ({users.length})
        </button>
      </div>

      {/* =====================================================================
          TAB 1: TEAMS & LIVE PROGRESSION MONITOR
         ===================================================================== */}
      {activeTab === "TEAMS" && (
        <section className="space-y-6">
          <form
            onSubmit={handleCreateTeam}
            className="p-4 rounded-2xl bg-card border border-border flex flex-wrap items-center gap-3"
          >
            <input
              type="text"
              required
              placeholder="Create a new Team Name manually..."
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create Team
            </button>
            <button
              type="button"
              onClick={() =>
                adminAction(
                  { action: "AUTO_ASSIGN_GROUPS", groupSize: 4 },
                  "Assigned teams into groups of 4!"
                )
              }
              className="px-4 py-2.5 rounded-xl border border-primary text-xs font-extrabold hover:bg-primary hover:text-primary-foreground transition"
            >
              Auto-Group (4 per group)
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((t: any) => (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-card border border-border space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            adminAction(
                              {
                                action: "UPDATE_TEAM",
                                teamId: t.id,
                                status: e.target.value,
                              },
                              `Updated ${t.name} status`
                            )
                          }
                          className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-1 rounded bg-background border border-border"
                        >
                          <option value="ASSEMBLING">ASSEMBLING</option>
                          <option value="VOTING">VOTING</option>
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="READY_FINAL">READY_FINAL</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                        <select
                          value={t.group || ""}
                          onChange={(e) =>
                            adminAction(
                              {
                                action: "UPDATE_TEAM",
                                teamId: t.id,
                                group: e.target.value || null,
                              },
                              `Updated ${t.name} group`
                            )
                          }
                          className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-1 rounded bg-background border border-border"
                        >
                          <option value="">No Group</option>
                          <option value="GROUP_A">Group A</option>
                          <option value="GROUP_B">Group B</option>
                          <option value="GROUP_C">Group C</option>
                          <option value="GROUP_D">Group D</option>
                          <option value="GROUP_E">Group E</option>
                          <option value="GROUP_F">Group F</option>
                        </select>
                      </div>
                      <h3 className="text-lg font-black mt-1.5">{t.name}</h3>
                    </div>

                    <div className="text-right">
                      <span className="text-2xl font-black">{t.points}</span>
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        POINTS
                      </span>
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          onClick={() =>
                            adminAction({
                              action: "UPDATE_TEAM",
                              teamId: t.id,
                              points: Math.max(0, t.points - 5),
                            })
                          }
                          className="px-2 py-0.5 rounded bg-background border border-border text-[10px] font-bold"
                        >
                          -5
                        </button>
                        <button
                          onClick={() =>
                            adminAction({
                              action: "UPDATE_TEAM",
                              teamId: t.id,
                              points: t.points + 5,
                            })
                          }
                          className="px-2 py-0.5 rounded bg-primary text-primary-foreground text-[10px] font-bold"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Leader Selector */}
                  <div className="text-xs">
                    <label className="text-[11px] font-bold text-muted-foreground block">
                      Elected Team Leader:
                    </label>
                    <select
                      value={t.leaderId || ""}
                      onChange={(e) =>
                        adminAction(
                          {
                            action: "UPDATE_TEAM",
                            teamId: t.id,
                            leaderId: e.target.value || null,
                          },
                          "Updated Team Leader"
                        )
                      }
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                    >
                      <option value="">-- No Leader Yet --</option>
                      {t.members.map((m: any) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Members */}
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-muted-foreground">
                      Members ({t.members.length}):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {t.members.map((m: any) => (
                        <span
                          key={m.id}
                          className="px-2 py-1 rounded-md bg-background border border-border text-[11px] font-semibold flex items-center gap-1.5"
                        >
                          {m.name}
                          <button
                            onClick={() =>
                              adminAction({
                                action: "ASSIGN_USER_TEAM",
                                userId: m.id,
                                teamId: null,
                              })
                            }
                            title="Remove from team"
                            className="text-muted-foreground hover:text-foreground font-black"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border text-xs text-muted-foreground">
                    Completed ({t.completions.length}):{" "}
                    {t.completions.map((c: any) => c.quest.title).join(", ") ||
                      "None yet"}
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex justify-end">
                  <button
                    onClick={() =>
                      adminAction(
                        { action: "DELETE_TEAM", teamId: t.id },
                        `Deleted team ${t.name}`
                      )
                    }
                    className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Team
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          TAB 2: MAIN TASKS & SIDE QUESTS MANAGER (FULL CRUD)
         ===================================================================== */}
      {activeTab === "QUESTS" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateQuest}
            className="p-6 rounded-2xl bg-card border border-border space-y-4 h-fit"
          >
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Plus className="w-5 h-5" /> Add Activity / Stand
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

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Placeholder Activity Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Max Teammates Assigned at Once
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxAssignees}
                  onChange={(e) => setMaxAssignees(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Stand Location & Description
              </label>
              <input
                type="text"
                placeholder="Placeholder Stand Location"
                value={standLocation}
                onChange={(e) => setStandLocation(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs mb-2"
              />
              <textarea
                rows={3}
                placeholder="Placeholder instructions for participants..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs mb-2"
              />
              <input
                type="text"
                placeholder="Optional Paper Cypher Prompt (for your reference)"
                value={cypherText}
                onChange={(e) => setCypherText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs mb-2"
              />
              <input
                type="text"
                placeholder="Optional Cypher Answer"
                value={cypherAnswer}
                onChange={(e) => setCypherAnswer(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
            >
              Add Activity
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {quests.map((q: any) => (
              <div
                key={q.id}
                className="p-4 rounded-2xl bg-card border border-border flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-muted">
                      {q.type}
                    </span>
                    <span className="text-xs font-black">
                      +{q.basePoints} PTS
                    </span>
                    <span className="text-xs text-muted-foreground">
                      • Max {q.maxAssignees} members
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold">{q.title}</h4>
                  <p className="text-xs text-muted-foreground">
                    {q.description}
                  </p>
                  {q.standLocation && (
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      Location: {q.standLocation}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      setEditingQuest({
                        id: q.id,
                        title: q.title || "",
                        description: q.description || "",
                        standLocation: q.standLocation || "",
                        type: q.type || "MAIN_TASK",
                        basePoints: q.basePoints ?? 15,
                        maxAssignees: q.maxAssignees ?? 2,
                        isRequired: Boolean(q.isRequired),
                        isActive: Boolean(q.isActive),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() =>
                      adminAction({
                        action: "UPDATE_QUEST",
                        questId: q.id,
                        isActive: !q.isActive,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      q.isActive
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border"
                    }`}
                  >
                    {q.isActive ? "Active" : "Hidden"}
                  </button>
                  <button
                    onClick={() =>
                      adminAction(
                        { action: "DELETE_QUEST", questId: q.id },
                        `Deleted "${q.title}"`
                      )
                    }
                    className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingQuest && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveQuestEdit}
                className="w-full max-w-md rounded-2xl bg-card border-2 border-primary p-5 space-y-3 shadow-xl max-h-[90dvh] overflow-y-auto"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-black">Edit Activity / Stand</h3>
                  <button
                    type="button"
                    onClick={() => setEditingQuest(null)}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs font-bold"
                  >
                    Close
                  </button>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editingQuest.title}
                    onChange={(e) =>
                      setEditingQuest({ ...editingQuest, title: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={editingQuest.description}
                    onChange={(e) =>
                      setEditingQuest({
                        ...editingQuest,
                        description: e.target.value,
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Stand / Room Location
                  </label>
                  <input
                    type="text"
                    value={editingQuest.standLocation}
                    onChange={(e) =>
                      setEditingQuest({
                        ...editingQuest,
                        standLocation: e.target.value,
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground">
                      Base Points (1st Place)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingQuest.basePoints}
                      onChange={(e) =>
                        setEditingQuest({
                          ...editingQuest,
                          basePoints: Number(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground">
                      Max Members
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingQuest.maxAssignees}
                      onChange={(e) =>
                        setEditingQuest({
                          ...editingQuest,
                          maxAssignees: Number(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={editingQuest.isActive}
                      onChange={(e) =>
                        setEditingQuest({
                          ...editingQuest,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={editingQuest.isRequired}
                      onChange={(e) =>
                        setEditingQuest({
                          ...editingQuest,
                          isRequired: e.target.checked,
                        })
                      }
                    />
                    Required for Finale
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
                >
                  Save Activity Changes
                </button>
              </form>
            </div>
          )}

          {selectedCypherQuest && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl bg-card border-2 border-primary p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Printable Paper Cypher QR
                    </p>
                    <h3 className="text-lg font-black mt-0.5">
                      {selectedCypherQuest.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Reveals campus location:{" "}
                      <span className="font-bold text-foreground">
                        {selectedCypherQuest.standLocation || "N/A"}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedCypherQuest(null)}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs font-bold"
                  >
                    Close
                  </button>
                </div>

                <div id="cypher-qr-box" className="bg-white p-5 rounded-xl flex items-center justify-center border border-border">
                  <QRCodeSVG
                    value={selectedCypherQuest.cypherQrToken || ""}
                    size={220}
                    level="M"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase">
                    Signed QR Payload
                  </p>
                  <code className="block w-full p-2.5 rounded-lg bg-background border border-border text-[10px] break-all">
                    {selectedCypherQuest.cypherQrToken}
                  </code>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      downloadQrAsPng(
                        "cypher-qr-box",
                        `cypher-${selectedCypherQuest.title}`
                      )
                    }
                    className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Print QR
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        selectedCypherQuest.cypherQrToken || ""
                      );
                      setStatusMsg("Copied Cypher QR payload to clipboard.");
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2B: FINAL TREASURE HUNT CHAIN (RIDDLE -> IRL QR -> NEXT CLUE)
         ===================================================================== */}
      {activeTab === "TREASURE" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateTreasureStep}
            className="p-5 rounded-2xl bg-card border border-border space-y-4 h-fit"
          >
            <div>
              <h3 className="text-sm font-extrabold">
                Add Final Treasure Clue Step
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                When teams finish all previous objectives, they see Step 1&apos;s
                sentence/riddle, go to that IRL place, and scan the auto-generated
                QR code to unlock the next clue.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Step #
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={treasureOrder}
                  onChange={(e) => setTreasureOrder(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Clue Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clue 1: The Old Server Room"
                  value={treasureTitle}
                  onChange={(e) => setTreasureTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Sentence / Riddle Shown in App
              </label>
              <textarea
                rows={3}
                required
                placeholder="Write the riddle or cypher sentence that leads them to the IRL place..."
                value={treasureRiddle}
                onChange={(e) => setTreasureRiddle(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                IRL Location Note (Admin-only, where you hide the QR)
              </label>
              <input
                type="text"
                placeholder="e.g. Under the stairs in Building B"
                value={treasureLocationHint}
                onChange={(e) => setTreasureLocationHint(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs mb-2"
              />
              <label className="text-xs font-bold text-muted-foreground">
                Optional Cypher Answer (if solvable by text too)
              </label>
              <input
                type="text"
                placeholder="Leave blank if IRL QR scan is required"
                value={treasureAnswer}
                onChange={(e) => setTreasureAnswer(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
            >
              Add Clue & Auto-Generate QR
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {(data?.treasureSteps || []).length === 0 && (
              <div className="p-6 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
                No Final Treasure Hunt clues added yet. Add Step 1 on the left and its IRL QR code will be generated automatically.
              </div>
            )}

            {(data?.treasureSteps || []).map((s: any) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-card border border-border"
              >
                {editingTreasureStep?.id === s.id ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-primary text-primary-foreground">
                        Editing Step {s.stepOrder}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveTreasureStepEdit}
                          className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-extrabold"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingTreasureStep(null)}
                          className="px-3 py-1.5 rounded-lg border border-border text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={editingTreasureStep.title}
                      onChange={(e) =>
                        setEditingTreasureStep((prev: any) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm font-bold"
                    />
                    <textarea
                      rows={3}
                      placeholder="Riddle / sentence shown in app"
                      value={editingTreasureStep.riddleText}
                      onChange={(e) =>
                        setEditingTreasureStep((prev: any) => ({
                          ...prev,
                          riddleText: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                    <input
                      type="text"
                      placeholder="IRL Location Note (admin-only, where you hide the QR)"
                      value={editingTreasureStep.irlLocationHint}
                      onChange={(e) =>
                        setEditingTreasureStep((prev: any) => ({
                          ...prev,
                          irlLocationHint: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Optional Cypher Answer"
                        value={editingTreasureStep.cypherAnswer}
                        onChange={(e) =>
                          setEditingTreasureStep((prev: any) => ({
                            ...prev,
                            cypherAnswer: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={editingTreasureStep.stepOrder}
                        onChange={(e) =>
                          setEditingTreasureStep((prev: any) => ({
                            ...prev,
                            stepOrder: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-primary text-primary-foreground">
                          Step {s.stepOrder}
                        </span>
                        {s.cypherAnswer && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-muted">
                            Answer: {s.cypherAnswer}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-extrabold">{s.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        {s.riddleText}
                      </p>
                      {s.irlLocationHint && (
                        <div className="text-[11px] font-semibold text-muted-foreground">
                          QR Hidden At: {s.irlLocationHint}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => startEditTreasureStep(s)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => setSelectedTreasureStep(s)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted flex items-center gap-1"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        IRL QR
                      </button>
                      <button
                        onClick={() =>
                          adminAction(
                            { action: "DELETE_TREASURE_STEP", stepId: s.id },
                            `Deleted "${s.title}"`
                          )
                        }
                        className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {selectedTreasureStep && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl bg-card border-2 border-primary p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Auto-Generated IRL Treasure QR (Step{" "}
                      {selectedTreasureStep.stepOrder})
                    </p>
                    <h3 className="text-lg font-black mt-0.5">
                      {selectedTreasureStep.title}
                    </h3>
                    {selectedTreasureStep.irlLocationHint && (
                      <p className="text-xs text-muted-foreground">
                        Stick at:{" "}
                        <span className="font-bold text-foreground">
                          {selectedTreasureStep.irlLocationHint}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setSelectedTreasureStep(null)}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs font-bold"
                  >
                    Close
                  </button>
                </div>

                <div id="treasure-qr-box" className="bg-white p-5 rounded-xl flex items-center justify-center border border-border">
                  <QRCodeSVG
                    value={selectedTreasureStep.treasureQrToken || ""}
                    size={220}
                    level="M"
                  />
                </div>

                <p className="text-[11px] font-bold text-muted-foreground">
                  404-Guarded: Regular phone cameras open a 404 page. Only the RI Hunt app unlocks the Golden Ticket!
                </p>

                <code className="block w-full p-2.5 rounded-lg bg-background border border-border text-[10px] break-all">
                  {selectedTreasureStep.treasureQrToken}
                </code>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      downloadQrAsPng(
                        "treasure-qr-box",
                        `treasure-step-${selectedTreasureStep.stepOrder}-${selectedTreasureStep.title}`
                      )
                    }
                    className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Print QR
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        selectedTreasureStep.treasureQrToken || ""
                      );
                      setStatusMsg("Copied IRL Treasure QR payload to clipboard.");
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CAMPUS TROLL / EASTER EGG QRs */}
          <div className="lg:col-span-3 pt-6 border-t border-border grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminAction(
                  {
                    action: "CREATE_EASTER_EGG",
                    title: eggTitle,
                    trollMessage: eggMessage,
                    locationNote: eggLocation,
                    bonusPoints: eggBonusPoints,
                    maxClaims: eggMaxClaims,
                  },
                  `Generated ${eggBonusPoints > 0 ? "Hidden Envelope" : "Troll"} QR "${eggTitle}"!`
                );
                setEggTitle("");
                setEggMessage("");
                setEggLocation("");
                setEggBonusPoints(0);
                setEggMaxClaims(0);
              }}
              className="p-5 sm:p-6 rounded-2xl bg-card border border-border space-y-3 h-fit"
            >
              <div>
                <h3 className="text-lg font-extrabold flex items-center gap-2">
                  <QrCode className="w-5 h-5" /> Add Troll / Hidden Envelope QR
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Print and hide these around campus. Regular cameras hit 404; only the RI Hunt app reveals your message (or awards envelope bonus points!).
                </p>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  QR Label
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cafeteria Decoy or Hidden Envelope #1"
                  value={eggTitle}
                  onChange={(e) => setEggTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Bonus PTS (0 = Troll)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eggBonusPoints}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEggBonusPoints(val);
                      if (val > 0 && eggMaxClaims === 0) setEggMaxClaims(1);
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Max Claims (0 = ∞)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eggMaxClaims}
                    onChange={(e) => setEggMaxClaims(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Troll / Easter Egg Message (Shown in App)
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Nice try! Not the Golden Ticket — check near Building B!"
                  value={eggMessage}
                  onChange={(e) => setEggMessage(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Campus Location Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Behind vending machine"
                  value={eggLocation}
                  onChange={(e) => setEggLocation(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
              >
                Generate 404-Guarded Troll QR
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {(data?.easterEggs || []).length === 0 ? (
                <div className="p-6 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
                  No Troll / Easter Egg QRs created yet. Add one on the left to generate printable 404-guarded QRs.
                </div>
              ) : (
                (data?.easterEggs || []).map((egg: any) => (
                  <div
                    key={egg.id}
                    className="p-4 rounded-2xl bg-card border border-border space-y-2"
                  >
                    {editingEgg && editingEgg.id === egg.id ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!editingEgg) return;
                          await adminAction(
                            {
                              action: "UPDATE_EASTER_EGG",
                              eggId: egg.id,
                              title: editingEgg.title,
                              trollMessage: editingEgg.trollMessage,
                              locationNote: editingEgg.locationNote,
                            },
                            `Updated "${editingEgg.title}"`
                          );
                          setEditingEgg(null);
                        }}
                        className="space-y-2"
                      >
                        <input
                          type="text"
                          required
                          value={editingEgg.title}
                          onChange={(e) =>
                            setEditingEgg((prev: any) =>
                              prev ? { ...prev, title: e.target.value } : null
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                        />
                        <textarea
                          rows={2}
                          required
                          value={editingEgg.trollMessage}
                          onChange={(e) =>
                            setEditingEgg((prev: any) =>
                              prev
                                ? { ...prev, trollMessage: e.target.value }
                                : null
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Location note"
                          value={editingEgg.locationNote || ""}
                          onChange={(e) =>
                            setEditingEgg((prev: any) =>
                              prev
                                ? { ...prev, locationNote: e.target.value }
                                : null
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEgg(null)}
                            className="px-3 py-1.5 rounded-lg border border-border text-xs font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 max-w-xl">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-muted">
                              {egg.bonusPoints > 0
                                ? `Hidden Envelope (+${egg.bonusPoints} PTS)`
                                : "Troll / Easter Egg"}
                            </span>
                            <span className="text-[10px] font-bold text-muted-foreground">
                              Scans: {egg.scanCount ?? 0}
                              {egg.maxClaims > 0 ? ` / ${egg.maxClaims}` : ""}
                            </span>
                          </div>
                          <h4 className="text-sm font-extrabold">{egg.title}</h4>
                          <p className="text-xs text-muted-foreground">
                            &ldquo;{egg.trollMessage}&rdquo;
                          </p>
                          {egg.locationNote && (
                            <p className="text-[11px] font-semibold text-muted-foreground">
                              Location: {egg.locationNote}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingEgg(egg)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedEgg(egg)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-background hover:bg-muted flex items-center gap-1"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            Show QR
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adminAction(
                                { action: "DELETE_EASTER_EGG", eggId: egg.id },
                                `Deleted "${egg.title}"`
                              )
                            }
                            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {selectedEgg && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl bg-card border-2 border-primary p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      404-Guarded Campus Troll QR
                    </p>
                    <h3 className="text-lg font-black mt-0.5">
                      {selectedEgg.title}
                    </h3>
                    {selectedEgg.locationNote && (
                      <p className="text-xs text-muted-foreground">
                        Stick at:{" "}
                        <span className="font-bold text-foreground">
                          {selectedEgg.locationNote}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setSelectedEgg(null)}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs font-bold"
                  >
                    Close
                  </button>
                </div>

                <div id="egg-qr-box" className="bg-white p-5 rounded-xl flex items-center justify-center border border-border">
                  <QRCodeSVG
                    value={selectedEgg.eggQrToken || ""}
                    size={220}
                    level="M"
                  />
                </div>

                <p className="text-[11px] font-bold text-muted-foreground">
                  Scanning with a regular phone camera opens a 404 page. Scanning in the RI Hunt app reveals: &ldquo;{selectedEgg.trollMessage}&rdquo;
                </p>

                <code className="block w-full p-2.5 rounded-lg bg-background border border-border text-[10px] break-all">
                  {selectedEgg.eggQrToken}
                </code>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      downloadQrAsPng("egg-qr-box", `campus-qr-${selectedEgg.title}`)
                    }
                    className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Print QR
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        selectedEgg.eggQrToken || ""
                      );
                      setStatusMsg("Copied Troll QR URL to clipboard.");
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-border bg-background text-xs font-bold"
                  >
                    Copy URL
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 3: PVP CHALLENGES MONITOR & DYNAMIC EVENT SETTINGS
         ===================================================================== */}
      {activeTab === "DUELS_CONFIG" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveConfig}
            className="p-6 rounded-2xl bg-card border border-border space-y-4"
          >
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Settings className="w-5 h-5" /> Event &amp; Cypher Configuration
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Event Title
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Event Subtitle
              </label>
              <input
                type="text"
                value={eventSubtitle}
                onChange={(e) => setEventSubtitle(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Target Treasure PTS (to unlock Clue #1)
                </label>
                <input
                  type="number"
                  min={0}
                  value={targetPoints}
                  onChange={(e) => setTargetPoints(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireAllMain}
                  onChange={(e) => setRequireAllMain(e.target.checked)}
                  className="rounded border-border"
                />
                Require ALL Main Stands (ignore points threshold)
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Stand Points — 1v1 Mode
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Winner (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={standWinPoints}
                    onChange={(e) => setStandWinPoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    Loser (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={standLosePoints}
                    onChange={(e) => setStandLosePoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Stand Points — Group Bracket Mode (4 Teams)
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    1st Place (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bracketFirstPoints}
                    onChange={(e) => setBracketFirstPoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    2nd Place (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bracketSecondPoints}
                    onChange={(e) => setBracketSecondPoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    3rd Place (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bracketThirdPoints}
                    onChange={(e) => setBracketThirdPoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground">
                    4th Place (pts)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bracketFourthPoints}
                    onChange={(e) => setBracketFourthPoints(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1 border-t border-border">
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Cypher Timer (sec)
                </label>
                <input
                  type="number"
                  min={30}
                  value={ransomDurationSec}
                  onChange={(e) => setRansomDurationSec(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Clue Penalty (pts)
                </label>
                <input
                  type="number"
                  min={0}
                  value={ransomClueCost}
                  onChange={(e) => setRansomClueCost(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  Attack Drain (pts)
                </label>
                <input
                  type="number"
                  min={0}
                  value={ransomSuccessDrain}
                  onChange={(e) =>
                    setRansomSuccessDrain(Number(e.target.value))
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">
                  0-Clue Defend Penalty
                </label>
                <input
                  type="number"
                  min={0}
                  value={ransomFailPenalty}
                  onChange={(e) => setRansomFailPenalty(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground">
                Final Treasure Clue (Unlocked after Master Team QR Scan)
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
              Save All Event & Challenge Settings
            </button>
          </form>

          {/* Live PvP Duel Monitor + Ransomware Club Word Pool */}
          <div className="space-y-6">
            {/* Club Word Pool for Ransomware */}
            <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
              <div>
                <h3 className="text-base font-extrabold">
                  Ransomware Club Word Pool ({data?.ransomwareWords?.length || 0})
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Team Leaders pick from these secret club words when launching a 5-min Ransomware Attack.
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminAction(
                    {
                      action: "CREATE_RANSOMWARE_WORD",
                      word: newRansomWord,
                      category: newRansomCategory,
                    },
                    `Added "${newRansomWord.toUpperCase()}" to Club Word Pool!`
                  );
                  setNewRansomWord("");
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  required
                  placeholder="Word (e.g. SMARTILAB)"
                  value={newRansomWord}
                  onChange={(e) => setNewRansomWord(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold uppercase"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={newRansomCategory}
                  onChange={(e) => setNewRansomCategory(e.target.value)}
                  className="w-28 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
                >
                  Add
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {(data?.ransomwareWords || []).map((w: any) =>
                  editingRansomWord && editingRansomWord.id === w.id ? (
                    <form
                      key={w.id}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!editingRansomWord) return;
                        await adminAction(
                          {
                            action: "UPDATE_RANSOMWARE_WORD",
                            wordId: w.id,
                            word: editingRansomWord.word,
                            category: editingRansomWord.category,
                          },
                          `Updated "${editingRansomWord.word.toUpperCase()}"`
                        );
                        setEditingRansomWord(null);
                      }}
                      className="flex flex-wrap items-center gap-1.5 w-full p-2 rounded-xl bg-background border border-primary"
                    >
                      <input
                        type="text"
                        required
                        value={editingRansomWord.word}
                        onChange={(e) =>
                          setEditingRansomWord((prev) =>
                            prev ? { ...prev, word: e.target.value } : null
                          )
                        }
                        className="flex-1 min-w-[110px] px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-bold uppercase"
                      />
                      <input
                        type="text"
                        value={editingRansomWord.category}
                        onChange={(e) =>
                          setEditingRansomWord((prev) =>
                            prev ? { ...prev, category: e.target.value } : null
                          )
                        }
                        className="w-24 px-2.5 py-1 rounded-lg bg-card border border-border text-xs"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRansomWord(null)}
                        className="px-2 py-1 rounded-lg border border-border text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <span
                      key={w.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background border border-border text-xs font-bold"
                    >
                      {w.word}
                      <span className="text-[10px] text-muted-foreground">
                        ({w.category})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingRansomWord({
                            id: w.id,
                            word: w.word,
                            category: w.category || "Club",
                          })
                        }
                        className="text-[10px] underline text-muted-foreground hover:text-foreground ml-1"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          adminAction(
                            { action: "DELETE_RANSOMWARE_WORD", wordId: w.id },
                            `Removed ${w.word}`
                          )
                        }
                        className="text-muted-foreground hover:text-foreground"
                      >
                        &times;
                      </button>
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: USERS & STAFF ROLES DIRECTORY
         ===================================================================== */}
      {activeTab === "USERS" && (
        <section className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminAction(
                {
                  action: "CREATE_STAFF_ACCOUNT",
                  name: newStaffName,
                  email: newStaffEmail,
                  password: newStaffPassword,
                },
                `Created Staff account for ${newStaffEmail.trim().toLowerCase()}!`
              );
              setNewStaffName("");
              setNewStaffEmail("");
              setNewStaffPassword("");
            }}
            className="p-4 rounded-2xl border border-border bg-card space-y-3"
          >
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Create Staff Account
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Staff accounts are auto-verified and can sign in immediately on the Staff Portal (/staff).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                placeholder="Staff Full Name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
              />
              <input
                type="email"
                required
                autoCapitalize="none"
                placeholder="staff@gmail.com"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={newStaffPassword}
                onChange={(e) => setNewStaffPassword(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Create Staff
              </button>
            </div>
          </form>

          <div className="p-4 rounded-2xl border border-border bg-card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Email Verification Controls
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Verify all pending users in one click or auto-verify new @emsi-edu.ma signups if university email is slow.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  adminAction(
                    { action: "TOGGLE_AUTO_VERIFY" },
                    `Auto-Verify Signups ${
                      data?.config?.autoVerifyUsers ? "DISABLED" : "ENABLED"
                    }!`
                  )
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border ${
                  data?.config?.autoVerifyUsers
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border"
                }`}
              >
                Auto-Verify Signups:{" "}
                {data?.config?.autoVerifyUsers ? "ON" : "OFF"}
              </button>
              <button
                onClick={() =>
                  adminAction(
                    { action: "VERIFY_ALL_USERS" },
                    "All pending users have been verified!"
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verify All Pending
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-border overflow-x-auto bg-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground uppercase">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Verified</th>
                  <th className="p-3.5">Team Assignment</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Actions</th>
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
                          onClick={() =>
                            adminAction({
                              action: "VERIFY_USER",
                              userId: u.id,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-bold"
                        >
                          Instant Verify
                        </button>
                      )}
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.teamId || ""}
                        onChange={(e) =>
                          adminAction({
                            action: "ASSIGN_USER_TEAM",
                            userId: u.id,
                            teamId: e.target.value || null,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-background border border-border font-bold"
                      >
                        <option value="">-- Unassigned --</option>
                        {teams.map((t: any) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          adminAction({
                            action: "SET_USER_ROLE",
                            userId: u.id,
                            role: e.target.value,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-background border border-border font-bold"
                      >
                        <option value="PARTICIPANT">PARTICIPANT</option>
                        <option value="STAFF">STAFF</option>
                        <option value="GAME_MASTER">GAME_MASTER</option>
                      </select>
                    </td>
                    <td className="p-3.5">
                      <button
                        onClick={() =>
                          adminAction({ action: "DELETE_USER", userId: u.id })
                        }
                        className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
