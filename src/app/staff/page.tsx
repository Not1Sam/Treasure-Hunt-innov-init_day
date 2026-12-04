"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Camera,
  Users,
  CheckCircle2,
  XCircle,
  Trophy,
  Monitor,
  Lock,
  Plus,
  LogOut,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { triggerHaptic } from "@/lib/native-pwa";

type ScannerMode = "QUEST" | "TEAM_BUILD" | "FINAL";

export default function StaffScannerPage() {
  const [me, setMe] = useState<any>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ScannerMode>("QUEST");

  // Team Builder state
  const [newTeamName, setNewTeamName] = useState("");
  const [activeTeamId, setActiveTeamId] = useState("");

  // Stand Task (Winner / Loser or Group Bracket Team QR) state
  const [selectedQuestId, setSelectedQuestId] = useState("");
  const [standOutcome, setStandOutcome] = useState<
    "WINNER" | "LOSER" | "FIRST" | "SECOND" | "THIRD" | "FOURTH"
  >("WINNER");

  // Staff Login Gate state
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffLoginError, setStaffLoginError] = useState("");
  const [staffLoginLoading, setStaffLoginLoading] = useState(false);

  // Camera & manual token state (for Set Team & Final QR)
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
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const processScannedToken = useCallback(
    async (qrToken: string) => {
      setFeedback(null);
      let payload: Record<string, any> = {};

      if (mode === "TEAM_BUILD") {
        if (!activeTeamId) {
          setFeedback({
            type: "error",
            text: "Create or select an active team first before scanning members!",
          });
          return;
        }
        payload = {
          action: "SCAN_MEMBER_INTO_TEAM",
          teamId: activeTeamId,
          qrToken,
        };
      } else if (mode === "FINAL") {
        payload = {
          action: "VALIDATE_FINAL_TREASURE",
          qrToken,
        };
      } else if (mode === "QUEST") {
        if (!selectedQuestId) {
          setFeedback({
            type: "error",
            text: "Select a Stand first before scanning a Team QR!",
          });
          return;
        }
        payload = {
          action: "VALIDATE_QUEST",
          questId: selectedQuestId,
          outcome: standOutcome,
          qrToken,
        };
      } else {
        return;
      }

      try {
        const res = await fetch("/api/staff/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok) {
          triggerHaptic([40, 80, 40]);
          setFeedback({ type: "success", text: data.message });
          setManualQrToken("");
          await loadData();
        } else {
          triggerHaptic([120]);
          setFeedback({
            type: "error",
            text: data.error || "Validation failed.",
          });
        }
      } catch {
        setFeedback({ type: "error", text: "Network error during scan." });
      }
    },
    [mode, activeTeamId, selectedQuestId, standOutcome, loadData]
  );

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
          text: "Camera permission denied or unavailable. Use the manual paste box below.",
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
  }, [cameraActive, processScannedToken]);

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/staff/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_TEAM", teamName: newTeamName }),
    });
    const data = await res.json();
    if (res.ok) {
      triggerHaptic(30);
      setActiveTeamId(data.team.id);
      setNewTeamName("");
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
      triggerHaptic([30, 50, 30]);
      setFeedback({ type: "success", text: data.message });
      setActiveTeamId("");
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
        Loading Staff Portal...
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
  const quests = (dashboard?.quests || []).filter((q: any) => q.isActive);
  const currentAssemblingTeam = teams.find((t: any) => t.id === activeTeamId);
  const selectedQuest = quests.find((q: any) => q.id === selectedQuestId);
  const activeTeams = teams.filter(
    (t: any) => t.status === "ACTIVE" || t.status === "READY_FINAL"
  );

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-background text-foreground max-w-md mx-auto border-x border-border/40 flex flex-col">
      <header className="px-4 py-3.5 border-b border-border flex items-center justify-between bg-background/95 backdrop-blur">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
            {user.role.replace("_", " ")}
          </span>
          <h1 className="text-sm font-extrabold">Staff Portal</h1>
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

      {/* Main Scrollable Content */}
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

        {/* MODE 1: STAND TASK SELECTION -> TEAM COMPLETION (NO QR NEEDED) */}
        {mode === "QUEST" && (
          <div className="space-y-3">
            {!selectedQuest ? (
              <>
                <div>
                  <h2 className="text-base font-extrabold">
                    Select Stand / Activity ({quests.length})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Tap a stand to validate teams that completed it.
                  </p>
                </div>
                {quests.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-card border border-border text-xs text-muted-foreground">
                    No active stands/challenges found. Add them in Admin.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {quests.map((q: any) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic(10);
                          setSelectedQuestId(q.id);
                          setStandOutcome("WINNER");
                          setCameraActive(false);
                          setManualQrToken("");
                          setFeedback(null);
                        }}
                        className="w-full p-4 rounded-2xl bg-card border border-border hover:border-primary text-left flex items-center justify-between gap-3 transition active:scale-[0.99]"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black px-2 py-0.5 rounded-md bg-primary text-primary-foreground">
                              +{q.basePoints} pts
                            </span>
                            {q.standLocation && (
                              <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 shrink-0" />
                                {q.standLocation}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-extrabold truncate">
                            {q.title}
                          </h3>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="p-4 rounded-2xl bg-card border border-border space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedQuestId("");
                      setCameraActive(false);
                      setManualQrToken("");
                      setFeedback(null);
                    }}
                    className="text-xs font-extrabold px-3 py-1.5 rounded-lg border border-border bg-background"
                  >
                    &larr; Switch Stand
                  </button>
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-primary text-primary-foreground">
                    Win +{selectedQuest.basePoints} / Lose +5 pts
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-black">{selectedQuest.title}</h2>
                  {selectedQuest.standLocation && (
                    <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {selectedQuest.standLocation}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                    {selectedQuest.description}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-border">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    {dashboard?.config?.groupTournamentMode
                      ? "Group Bracket (4 Teams): Tap Rank & Scan Team QR"
                      : "Tap Winner or Loser & Scan Team QR"}
                  </label>
                  {dashboard?.config?.groupTournamentMode ? (
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: "FIRST",
                            label: "1st Place",
                            pts: dashboard?.config?.bracketFirstPoints ?? 15,
                            sub: "Winners' Final Win",
                          },
                          {
                            id: "SECOND",
                            label: "2nd Place",
                            pts: dashboard?.config?.bracketSecondPoints ?? 10,
                            sub: "Winners' Final Loss",
                          },
                          {
                            id: "THIRD",
                            label: "3rd Place",
                            pts: dashboard?.config?.bracketThirdPoints ?? 5,
                            sub: "Losers' Match Win",
                          },
                          {
                            id: "FOURTH",
                            label: "4th Place",
                            pts: dashboard?.config?.bracketFourthPoints ?? 0,
                            sub: "Losers' Match Loss",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic(15);
                            setStandOutcome(opt.id);
                            setCameraActive(true);
                          }}
                          className={`py-3 px-2.5 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center gap-0.5 border-2 transition ${
                            standOutcome === opt.id
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-foreground border-border"
                          }`}
                        >
                          <span>
                            {opt.label} (+{opt.pts} pts)
                          </span>
                          <span className="text-[10px] opacity-80">
                            {opt.sub}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          setStandOutcome("WINNER");
                          setCameraActive(true);
                        }}
                        className={`py-3.5 px-3 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center gap-1 border-2 transition ${
                          standOutcome === "WINNER"
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-foreground border-border"
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Winner (+{dashboard?.config?.standWinPoints ?? 15} pts)</span>
                        <span className="text-[10px] opacity-80">
                          Scan Team QR
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          setStandOutcome("LOSER");
                          setCameraActive(true);
                        }}
                        className={`py-3.5 px-3 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center gap-1 border-2 transition ${
                          standOutcome === "LOSER"
                            ? "bg-card text-foreground border-primary"
                            : "bg-background text-foreground border-border"
                        }`}
                      >
                        <XCircle className="w-5 h-5" />
                        <span>Loser (+{dashboard?.config?.standLosePoints ?? 5} pts)</span>
                        <span className="text-[10px] opacity-80">
                          Scan Team QR
                        </span>
                      </button>
                    </div>
                  )}

                  {cameraActive && (
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-primary">
                          Scanning for: {standOutcome} (+
                          {standOutcome === "WINNER" || standOutcome === "FIRST"
                            ? selectedQuest.basePoints || 15
                            : standOutcome === "SECOND"
                            ? 10
                            : standOutcome === "LOSER" || standOutcome === "THIRD"
                            ? 5
                            : 0}{" "}
                          pts)
                        </span>
                        <button
                          type="button"
                          onClick={() => setCameraActive(false)}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg border border-border"
                        >
                          Stop Camera
                        </button>
                      </div>
                      <div
                        id="staff-qr-reader"
                        className="w-full rounded-2xl overflow-hidden border border-border bg-background"
                      />
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={manualQrToken}
                      onChange={(e) => setManualQrToken(e.target.value)}
                      placeholder="Or paste Team EMSI1... QR token"
                      className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      disabled={!manualQrToken.trim()}
                      onClick={() => processScannedToken(manualQrToken)}
                      className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold disabled:opacity-40"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </div>
            )}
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
                1. Create a New Team
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. Phoenix / Alpha"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1"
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
                className="w-full px-3.5 py-3 rounded-xl bg-background border border-border text-sm font-bold"
              >
                <option value="">-- Select Team --</option>
                {teams
                  .filter((t: any) => t.status === "ASSEMBLING")
                  .map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.members.length} members • {t.status})
                    </option>
                  ))}
              </select>

              {currentAssemblingTeam && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-muted-foreground">
                    Scanned Members ({currentAssemblingTeam.members.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentAssemblingTeam.members.map((m: any) => (
                      <span
                        key={m.id}
                        className="px-2.5 py-1 rounded-full bg-background border border-border text-xs font-bold"
                      >
                        {m.name}
                      </span>
                    ))}
                  </div>
                  {currentAssemblingTeam.status === "ASSEMBLING" &&
                    currentAssemblingTeam.members.length > 0 && (
                      <button
                        type="button"
                        onClick={handleLockTeamStartVoting}
                        className="w-full mt-2 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" /> Lock Team &amp; Start
                        Leader Voting
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 3: GAME MASTER FINAL TREASURE VALIDATION */}
        {mode === "FINAL" && isGameMaster && (
          <div className="p-4 rounded-2xl bg-card border-2 border-primary space-y-2">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Trophy className="w-4 h-4" /> Final Treasure Validation
            </h2>
            <p className="text-xs text-muted-foreground">
              Scan the Team Leader&apos;s Master Team QR code to verify completion
              and unlock the Final Treasure on their phones.
            </p>
          </div>
        )}

        {/* QR CAMERA SCANNER + MANUAL PASTE FALLBACK (ONLY FOR SET TEAM & FINAL QR) */}
        {(mode === "TEAM_BUILD" || mode === "FINAL") && (
          <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                QR Scanner
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setCameraActive(!cameraActive);
                }}
                className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                {cameraActive ? "Stop Camera" : "Open Camera"}
              </button>
            </div>

            {cameraActive && (
              <div className="rounded-xl overflow-hidden border border-border bg-black">
                <div id="staff-qr-reader" className="w-full" />
              </div>
            )}

            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-bold text-muted-foreground block">
                Fallback: Paste QR Payload (EMSI1...)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="EMSI1...."
                  value={manualQrToken}
                  onChange={(e) => setManualQrToken(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (manualQrToken.trim()) {
                      processScannedToken(manualQrToken.trim());
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
                >
                  Verify
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar (Stand | Set Team | Final QR) */}
      <nav className="border-t border-border bg-background/95 backdrop-blur px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setMode("QUEST");
            setCameraActive(false);
            setFeedback(null);
          }}
          className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
            mode === "QUEST"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Stand
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setMode("TEAM_BUILD");
            setFeedback(null);
          }}
          className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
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
            triggerHaptic(10);
            setMode("FINAL");
            setFeedback(null);
          }}
          disabled={!isGameMaster}
          title={isGameMaster ? undefined : "Game Master access required"}
          className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
            mode === "FINAL"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          } ${!isGameMaster ? "opacity-40 cursor-not-allowed" : ""}`}
        >
          <Trophy className="w-4 h-4" />
          Final QR{!isGameMaster && " (GM)"}
        </button>
      </nav>
    </div>
  );
}
