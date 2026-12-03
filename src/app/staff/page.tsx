"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Camera,
  Users,
  CheckCircle2,
  Swords,
  Trophy,
  ArrowLeft,
  Monitor,
  Lock,
  Plus,
  LogOut,
} from "lucide-react";
import { triggerHaptic } from "@/lib/native-pwa";

type ScannerMode = "QUEST" | "TEAM_BUILD" | "DUEL" | "FINAL";

export default function StaffScannerPage() {
  const [me, setMe] = useState<any>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ScannerMode>("QUEST");

  // Team assembly state (Game Master)
  const [newTeamName, setNewTeamName] = useState("");
  const [activeTeamId, setActiveTeamId] = useState("");

  // Quest validation state (Station Staff)
  const [selectedQuestId, setSelectedQuestId] = useState("");

  // PvP Duel state
  const [challengerTeamId, setChallengerTeamId] = useState("");
  const [defenderTeamId, setDefenderTeamId] = useState("");
  const [wagerPoints, setWagerPoints] = useState(3);
  const [duelScanTarget, setDuelScanTarget] = useState<
    "CHALLENGER" | "DEFENDER"
  >("CHALLENGER");

  // Camera & manual token state
  const [customPoints, setCustomPoints] = useState<string>("");
  const [adjustTeamId, setAdjustTeamId] = useState<string>("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffLoginError, setStaffLoginError] = useState("");
  const [staffLoginLoading, setStaffLoginLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualQrToken, setManualQrToken] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const scannerRef = useRef<any>(null);

  const loadData = useCallback(async () => {
    try {
      const [meRes, dashRes] = await Promise.all([
        fetch("/api/me/state", { cache: "no-store" }),
        fetch("/api/admin/dashboard", { cache: "no-store" }),
      ]);
      const meData = await meRes.json();
      setMe(meData);
      if (dashRes.ok) {
        const dashData = await dashRes.json();
        setDashboard(dashData);
        if (!selectedQuestId && dashData.quests?.length > 0) {
          setSelectedQuestId(dashData.quests[0].id);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selectedQuestId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!cameraActive) {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    async function startScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode("staff-qr-reader");
        scannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          async (decodedText: string) => {
            triggerHaptic([40, 60, 80]);
            await qr.stop().catch(() => {});
            scannerRef.current = null;
            setCameraActive(false);
            await processScannedToken(decodedText);
          },
          () => {}
        );
        setTimeout(() => {
          document
            .getElementById("staff-qr-reader")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      } catch {
        setFeedback({
          type: "error",
          text: "Could not access camera. Ensure HTTPS or use manual token input below.",
        });
        setCameraActive(false);
      }
    }

    startScanner();
    return () => {
      cancelled = true;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [cameraActive, mode, activeTeamId, selectedQuestId, duelScanTarget]);

  async function processScannedToken(qrToken: string) {
    setFeedback(null);
    let payload: any = null;

    if (mode === "TEAM_BUILD") {
      if (!activeTeamId) {
        setFeedback({
          type: "error",
          text: "Create or select a Team first before scanning members!",
        });
        return;
      }
      payload = {
        action: "SCAN_MEMBER_INTO_TEAM",
        teamId: activeTeamId,
        qrToken,
      };
    } else if (mode === "QUEST") {
      if (!selectedQuestId) {
        setFeedback({
          type: "error",
          text: "Select which Task / Side Quest you are validating first!",
        });
        return;
      }
      payload = {
        action: "VALIDATE_QUEST",
        questId: selectedQuestId,
        qrToken,
        customPoints: customPoints.trim() !== "" ? Number(customPoints) : undefined,
      };
    } else if (mode === "DUEL") {
      payload = {
        action: "SCAN_DUEL_TEAM_QR",
        qrToken,
      };
    } else if (mode === "FINAL") {
      payload = {
        action: "VALIDATE_FINAL_TREASURE",
        qrToken,
      };
    }

    if (!payload) return;

    const res = await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      triggerHaptic([50, 70, 50]);
      if (mode === "DUEL" && data.team) {
        if (duelScanTarget === "CHALLENGER") {
          setChallengerTeamId(data.team.id);
          setDuelScanTarget("DEFENDER");
          setFeedback({
            type: "success",
            text: `Set Challenger: Team "${data.team.name}". Now scan Defender Team QR!`,
          });
        } else {
          setDefenderTeamId(data.team.id);
          setFeedback({
            type: "success",
            text: `Set Defender: Team "${data.team.name}". Ready to declare winner!`,
          });
        }
      } else {
        setFeedback({ type: "success", text: data.message });
      }
      setManualQrToken("");
      await loadData();
    } else {
      triggerHaptic(40);
      setFeedback({ type: "error", text: data.error || "Scan failed." });
    }
  }

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_TEAM",
        teamName: newTeamName,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNewTeamName("");
      setActiveTeamId(data.team.id);
      setFeedback({ type: "success", text: data.message });
      await loadData();
    } else {
      setFeedback({ type: "error", text: data.error });
    }
  }

  async function handleLockTeamStartVoting() {
    if (!activeTeamId) return;
    setFeedback(null);
    const res = await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "LOCK_TEAM_START_VOTING",
        teamId: activeTeamId,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      triggerHaptic([40, 80, 40]);
      setFeedback({ type: "success", text: data.message });
      await loadData();
    } else {
      setFeedback({ type: "error", text: data.error });
    }
  }

  async function handleResolveDuel(
    winner: "CHALLENGER" | "DEFENDER",
    pendingDuel?: any
  ) {
    setFeedback(null);
    const res = await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESOLVE_TEAM_DUEL",
        duelId: pendingDuel?.id,
        challengerTeamId: pendingDuel?.challengerTeamId || challengerTeamId,
        defenderTeamId: pendingDuel?.defenderTeamId || defenderTeamId,
        wagerPoints: pendingDuel?.wagerPoints || wagerPoints,
        winner,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      triggerHaptic([40, 80, 40]);
      setFeedback({ type: "success", text: data.message });
      await loadData();
    } else {
      setFeedback({ type: "error", text: data.error });
    }
  }

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setStaffLoginError("");
    setStaffLoginLoading(true);
    try {
      // Clear any existing participant session first
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: staffEmail.trim().toLowerCase(),
          password: staffPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStaffLoginError(data.error || "Invalid credentials.");
        return;
      }
      const role = data?.user?.role;
      if (role !== "STAFF" && role !== "GAME_MASTER") {
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        setStaffLoginError("This account does not have Staff access.");
        return;
      }
      setStaffPassword("");
      setLoading(true);
      await loadData();
    } catch {
      setStaffLoginError("Network error. Please try again.");
    } finally {
      setStaffLoginLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-background text-foreground text-sm font-bold">
        Loading Staff Scanner...
      </div>
    );
  }

  const user = me?.user;
  if (!user || (user.role !== "STAFF" && user.role !== "GAME_MASTER")) {
    const loggedInAsParticipant = Boolean(user);
    return (
      <div className="h-[100dvh] flex flex-col items-center justify-center p-6 bg-background text-foreground">
        <form
          onSubmit={handleStaffLogin}
          className="w-full max-w-sm p-6 rounded-2xl bg-card border border-border space-y-4"
        >
          <div className="text-center space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
              Staff Access
            </span>
            <h1 className="text-xl font-extrabold">Staff Sign In</h1>
            <p className="text-xs text-muted-foreground">
              {loggedInAsParticipant
                ? `You're signed in as ${user.email} (participant). Sign in with a staff account to continue.`
                : "Sign in with your Staff or Game Master account."}
            </p>
            <p className="text-[10px] text-muted-foreground/70">
              Game Master: use your Admin Panel account credentials.
            </p>
          </div>

          {staffLoginError && (
            <div className="p-3 rounded-xl border border-foreground text-xs font-semibold">
              {staffLoginError}
            </div>
          )}

          <input
            type="email"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="staff@example.com"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <input
            type="password"
            required
            autoComplete="current-password"
            placeholder="Password"
            value={staffPassword}
            onChange={(e) => setStaffPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={staffLoginLoading}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-extrabold disabled:opacity-60"
          >
            {staffLoginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  const isGameMaster = user.role === "GAME_MASTER";
  const teams = dashboard?.teams || [];
  const quests = dashboard?.quests || [];
  const pendingDuels = (dashboard?.duels || []).filter(
    (d: any) => d.status === "PENDING"
  );
  const currentAssemblingTeam = teams.find((t: any) => t.id === activeTeamId);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground max-w-md mx-auto border-x border-border/40 flex flex-col">
      <header className="px-4 py-3.5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
              {user.role.replace("_", " ")} •{" "}
              {process.env.NEXT_PUBLIC_APP_VERSION || "v1"}
            </span>
            <h1 className="text-sm font-extrabold">Staff QR Scanner</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isGameMaster && (
            <Link
              href="/admin"
              className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-bold flex items-center gap-1.5"
            >
              <Monitor className="w-3.5 h-3.5" />
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              setMe(null);
              setDashboard(null);
              setStaffEmail("");
              setStaffPassword("");
            }}
            aria-label="Sign out"
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mode Switcher Tabs */}
      <div className="p-3 grid grid-cols-4 gap-1.5 border-b border-border bg-card/50">
        <button
          type="button"
          onClick={() => {
            setMode("QUEST");
            setFeedback(null);
          }}
          className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition ${
            mode === "QUEST"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Stand Task
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("TEAM_BUILD");
            setFeedback(null);
          }}
          className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition ${
            mode === "TEAM_BUILD"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          }`}
        >
          <Users className="w-4 h-4" />
          Set Team
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("DUEL");
            setFeedback(null);
          }}
          className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition ${
            mode === "DUEL"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          }`}
        >
          <Swords className="w-4 h-4" />
          PvP Duel
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("FINAL");
            setFeedback(null);
          }}
          disabled={!isGameMaster}
          title={isGameMaster ? undefined : "Game Master access required"}
          className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition ${
            mode === "FINAL"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          } ${!isGameMaster ? "opacity-40 cursor-not-allowed" : ""}`}
        >
          <Trophy className="w-4 h-4" />
          Final QR{!isGameMaster && " (GM)"}
        </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 space-y-4 overflow-y-auto">
        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold ${
              feedback.type === "success"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-foreground"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* MODE 1: STATION STAFF TASK / SIDE QUEST VALIDATION */}
        {mode === "QUEST" && (
          <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
            <label className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground block">
              1. Select Your Task Stand / Side Quest
            </label>
            <select
              value={selectedQuestId}
              onChange={(e) => {
                setSelectedQuestId(e.target.value);
                const found = quests.find((q: any) => q.id === e.target.value);
                setCustomPoints(found ? String(found.basePoints) : "");
              }}
              className="w-full px-3.5 py-3 rounded-xl bg-background border border-border text-sm font-bold"
            >
              {quests.map((q: any) => (
                <option key={q.id} value={q.id}>
                  [{q.type === "SIDE_QUEST" ? "SIDE" : "MAIN"}] {q.title} (+
                  {q.basePoints} pts)
                </option>
              ))}
            </select>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                Points to Award Team (Optional Override)
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={customPoints}
                onChange={(e) => setCustomPoints(e.target.value)}
                placeholder="Default quest base points"
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Scan a participant&apos;s QR code below once they complete this
              challenge to assign points to their team.
            </p>

            <div className="pt-3 border-t border-border space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                Quick Hint Penalty / Bonus Adjustment
              </label>
              <select
                value={adjustTeamId}
                onChange={(e) => setAdjustTeamId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
              >
                <option value="">Select Team for Penalty / Bonus...</option>
                {teams.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.points} pts)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { delta: -2, label: "-2 Hint" },
                  { delta: -5, label: "-5 Hint" },
                  { delta: 5, label: "+5 Bonus" },
                  { delta: 10, label: "+10 Bonus" },
                ].map((btn) => (
                  <button
                    key={btn.delta}
                    type="button"
                    disabled={!adjustTeamId}
                    onClick={async () => {
                      const res = await fetch("/api/staff/scan", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "ADJUST_TEAM_POINTS",
                          teamId: adjustTeamId,
                          delta: btn.delta,
                          reason: btn.label,
                        }),
                      });
                      const data = await res.json();
                      setFeedback({
                        type: res.ok ? "success" : "error",
                        text: data.message || data.error || "Done",
                      });
                      if (res.ok) await loadData();
                    }}
                    className="py-2 rounded-xl border border-border bg-background text-[11px] font-extrabold disabled:opacity-40"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: STAFF / GAME MASTER TEAM CREATION & MEMBER SCANNING */}
        {mode === "TEAM_BUILD" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateTeam}
              className="p-4 rounded-2xl bg-card border border-border space-y-3"
            >
              <label className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground block">
                1. Ask Group for Team Name & Create Team
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Enter chosen Team Name..."
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Create
                </button>
              </div>
            </form>

            <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
              <label className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground block">
                2. Active Team Being Assembled
              </label>
              <select
                value={activeTeamId}
                onChange={(e) => setActiveTeamId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
              >
                <option value="">-- Select Team to Scan Members Into --</option>
                {teams.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.members.length} members • {t.status})
                  </option>
                ))}
              </select>

              {currentAssemblingTeam && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-muted-foreground">
                    Members in {currentAssemblingTeam.name} (
                    {currentAssemblingTeam.members.length}):
                  </div>
                  {currentAssemblingTeam.members.map((m: any) => (
                    <div
                      key={m.id}
                      className="px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold flex justify-between"
                    >
                      <span>{m.name}</span>
                      <span className="text-muted-foreground">{m.email}</span>
                    </div>
                  ))}

                  {currentAssemblingTeam.status === "ASSEMBLING" &&
                    currentAssemblingTeam.members.length > 0 && (
                      <button
                        type="button"
                        onClick={handleLockTeamStartVoting}
                        className="w-full mt-2 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-4 h-4" />
                        Lock Team & Trigger Team Leader Vote on Phones
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 3: TEAM-VS-TEAM CHALLENGE (PVP DUEL REFEREE) */}
        {mode === "DUEL" && (
          <div className="space-y-4">
            {/* Pending Duels Queue (Initiated by Team Leaders on their phones) */}
            {pendingDuels.length > 0 && (
              <div className="p-4 rounded-2xl bg-card border-2 border-primary space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider">
                  Pending Team Leader Challenges ({pendingDuels.length})
                </h3>
                {pendingDuels.map((d: any) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-background border border-border space-y-2 text-xs"
                  >
                    <div className="font-bold">
                      {d.challenger?.name} vs {d.defender?.name} ({d.wagerPoints}{" "}
                      PTS)
                    </div>
                    <div className="text-muted-foreground">
                      {d.challengeTitle}
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleResolveDuel("CHALLENGER", d)}
                        className="py-2 rounded-lg bg-primary text-primary-foreground font-extrabold"
                      >
                        {d.challenger?.name} Won (+{d.challengerWinReward})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveDuel("DEFENDER", d)}
                        className="py-2 rounded-lg border border-primary font-extrabold"
                      >
                        {d.defender?.name} Won (+{d.defenderWinReward})
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  Scan or Select Teams for Duel
                </h3>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDuelScanTarget("CHALLENGER")}
                    className={`px-2 py-1 rounded text-[10px] font-bold ${
                      duelScanTarget === "CHALLENGER"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background border border-border"
                    }`}
                  >
                    Scan Challenger
                  </button>
                  <button
                    type="button"
                    onClick={() => setDuelScanTarget("DEFENDER")}
                    className={`px-2 py-1 rounded text-[10px] font-bold ${
                      duelScanTarget === "DEFENDER"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background border border-border"
                    }`}
                  >
                    Scan Defender
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Initiating Team (Challenger — Must win or loses points)
                </label>
                <select
                  value={challengerTeamId}
                  onChange={(e) => setChallengerTeamId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                >
                  <option value="">-- Select or Scan Challenger Team --</option>
                  {teams.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.points} PTS)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Challenged Team (Defender — Wins double on defense!)
                </label>
                <select
                  value={defenderTeamId}
                  onChange={(e) => setDefenderTeamId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                >
                  <option value="">-- Select or Scan Defender Team --</option>
                  {teams.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.points} PTS)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Points Wagered
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={wagerPoints}
                  onChange={(e) => setWagerPoints(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleResolveDuel("CHALLENGER")}
                  className="py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
                >
                  Challenger Won
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveDuel("DEFENDER")}
                  className="py-3 rounded-xl bg-background border-2 border-primary text-foreground text-xs font-extrabold"
                >
                  Defender Won (2x)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE 4: FINAL TREASURE MASTER QR SCAN */}
        {mode === "FINAL" && isGameMaster && (
          <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
            <h3 className="text-sm font-extrabold">
              Final Treasure Master QR Validation
            </h3>
            <p className="text-xs text-muted-foreground">
              Ask the Team Leader to present their unlocked{" "}
              <strong>Master Team QR Code</strong>. Scanning it verifies all
              tasks are complete and unlocks the Final Treasure clue on every
              team member&apos;s phone!
            </p>
          </div>
        )}

        {/* Camera QR Scanner Box (Available in all modes including DUEL) */}
        <div className="p-4 rounded-2xl bg-card border border-border space-y-4">
          {!cameraActive ? (
            <button
              type="button"
              onClick={() => setCameraActive(true)}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <Camera className="w-5 h-5" />
              {mode === "DUEL"
                ? `Scan ${duelScanTarget} Team QR`
                : "Open Camera QR Scanner"}
            </button>
          ) : (
            <div className="space-y-3">
              <div
                id="staff-qr-reader"
                className="w-full rounded-2xl overflow-hidden border border-border bg-black"
              />
              <button
                type="button"
                onClick={() => setCameraActive(false)}
                className="w-full py-2.5 rounded-xl border border-border text-xs font-bold"
              >
                Close Camera
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-border space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Or Paste QR Token (Testing / Fallback)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="EMSI1...."
                value={manualQrToken}
                onChange={(e) => setManualQrToken(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => processScannedToken(manualQrToken)}
                disabled={!manualQrToken}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold disabled:opacity-40"
              >
                Validate
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
