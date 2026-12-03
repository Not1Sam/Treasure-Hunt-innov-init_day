"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  QrCode,
  Compass,
  Swords,
  Crown,
  CheckCircle2,
  Users,
  Sparkles,
  LogOut,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Trophy,
  MailCheck,
  UserCheck,
  MapPin,
  Camera,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { triggerHaptic, useScreenWakeLock } from "@/lib/native-pwa";

export default function ParticipantPWA() {
  const [state, setState] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState<"qr" | "tasks" | "duel">("qr");

  // Team Leader PvP Challenge initiation state
  const [defenderTeamId, setDefenderTeamId] = useState("");
  const [challengeTitle, setChallengeTitle] = useState("");
  const [wagerPoints, setWagerPoints] = useState<number>(3);

  // Paper Cypher QR scanner state
  const [cypherCameraActive, setCypherCameraActive] = useState(false);
  const [cypherTokenInput, setCypherTokenInput] = useState("");
  const [unlockedBanner, setUnlockedBanner] = useState<{
    title: string;
    standLocation: string;
  } | null>(null);
  const cypherScannerRef = useRef<any>(null);

  // Final Treasure Chain IRL scanner state
  const [treasureCameraActive, setTreasureCameraActive] = useState(false);
  const [treasureTokenInput, setTreasureTokenInput] = useState("");
  const [treasureAnswerInput, setTreasureAnswerInput] = useState("");
  const treasureScannerRef = useRef<any>(null);

  // Ransomware Attack state
  const [ransomTargetId, setRansomTargetId] = useState("");
  const [ransomCypher, setRansomCypher] = useState<"CAESAR" | "REVERSE" | "A1Z26">("CAESAR");
  const [ransomWordId, setRansomWordId] = useState("");
  const [ransomGuess, setRansomGuess] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/me/state", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setState(data);
        if (data?.config?.defaultDuelWager) {
          setWagerPoints((prev) => prev || data.config.defaultDuelWager);
        }
      }
    } catch {
      // silent polling retry
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
    // Register service worker for standalone PWA feel
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [fetchState]);

  useEffect(() => {
    if (!state?.authenticated) return;
    const interval = setInterval(fetchState, 2500);
    return () => clearInterval(interval);
  }, [fetchState, state?.authenticated]);

  useScreenWakeLock(Boolean(state?.authenticated && state?.user?.isVerified));

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    triggerHaptic(15);
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      const endpoint =
        authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Authentication failed.");
      } else {
        triggerHaptic([30, 50, 30]);
        await fetchState();
      }
    } catch {
      setErrorMsg("Network error. Check your connection.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    triggerHaptic(15);
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Invalid verification code.");
      } else {
        triggerHaptic([40, 60, 80]);
        await fetchState();
      }
    } catch {
      setErrorMsg("Could not verify code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendEmail() {
    triggerHaptic(15);
    setErrorMsg("");
    setInfoMsg("");
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resend" }),
    });
    const data = await res.json();
    if (res.ok) {
      setInfoMsg("New 6-digit code sent to your school inbox!");
    } else {
      setErrorMsg(data.error || "Could not resend email.");
    }
  }

  async function handleVoteLeader(candidateId: string) {
    triggerHaptic(25);
    await fetch("/api/team/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateId }),
    });
    await fetchState();
  }

  async function handleAssignQuest(questId: string | null) {
    triggerHaptic(20);
    setErrorMsg("");
    const res = await fetch("/api/team/assign-quest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Could not assign task.");
    }
    await fetchState();
  }

  async function handleInitiateChallenge(e: React.FormEvent) {
    e.preventDefault();
    triggerHaptic(25);
    setErrorMsg("");
    setInfoMsg("");
    const res = await fetch("/api/team/challenge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defenderTeamId,
        challengeTitle: challengeTitle || "Placeholder Team Challenge",
        wagerPoints,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      triggerHaptic([40, 70, 40]);
      setInfoMsg(data.message);
      setChallengeTitle("");
      await fetchState();
    } else {
      setErrorMsg(data.error || "Could not start challenge.");
    }
  }

  async function handleLogout() {
    triggerHaptic(15);
    await fetch("/api/auth/logout", { method: "POST" });
    setState({ authenticated: false, config: state?.config });
  }

  const handleScanCypher = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token) return;
      setErrorMsg("");
      setInfoMsg("");
      setSubmitting(true);
      try {
        const res = await fetch("/api/team/scan-cypher", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qrToken: token }),
        });
        const data = await res.json();
        if (res.ok && data.quest) {
          triggerHaptic([40, 60, 80]);
          setUnlockedBanner({
            title: data.quest.title,
            standLocation: data.quest.standLocation,
          });
          setCypherTokenInput("");
          await fetchState();
        } else {
          setErrorMsg(data.error || "Invalid Cypher Paper QR code.");
        }
      } catch {
        setErrorMsg("Network error while verifying Cypher QR.");
      } finally {
        setSubmitting(false);
      }
    },
    [fetchState]
  );

  useEffect(() => {
    if (!cypherCameraActive) {
      if (cypherScannerRef.current) {
        cypherScannerRef.current.stop().catch(() => {});
        cypherScannerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    async function startScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode("participant-cypher-reader");
        cypherScannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText: string) => {
            triggerHaptic([40, 60, 80]);
            await qr.stop().catch(() => {});
            cypherScannerRef.current = null;
            setCypherCameraActive(false);
            await handleScanCypher(decodedText);
          },
          () => {}
        );
        setTimeout(() => {
          document
            .getElementById("participant-cypher-reader")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      } catch {
        setErrorMsg(
          "Camera access unavailable. Paste the Cypher QR code below instead."
        );
        setCypherCameraActive(false);
      }
    }
    startScanner();

    return () => {
      cancelled = true;
      if (cypherScannerRef.current) {
        cypherScannerRef.current.stop().catch(() => {});
        cypherScannerRef.current = null;
      }
    };
  }, [cypherCameraActive, handleScanCypher]);

  const handleScanTreasureStep = useCallback(
    async (payload: { qrToken?: string; answer?: string }) => {
      setErrorMsg("");
      setInfoMsg("");
      setSubmitting(true);
      try {
        const res = await fetch("/api/team/scan-treasure-step", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok) {
          triggerHaptic([50, 70, 90]);
          setInfoMsg(data.message || "Clue unlocked!");
          setTreasureTokenInput("");
          setTreasureAnswerInput("");
          await fetchState();
        } else {
          setErrorMsg(data.error || "Could not verify Treasure clue.");
        }
      } catch {
        setErrorMsg("Network error while verifying Treasure clue.");
      } finally {
        setSubmitting(false);
      }
    },
    [fetchState]
  );

  useEffect(() => {
    if (!treasureCameraActive) {
      if (treasureScannerRef.current) {
        treasureScannerRef.current.stop().catch(() => {});
        treasureScannerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    async function startTreasureScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode("participant-treasure-reader");
        treasureScannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText: string) => {
            triggerHaptic([40, 60, 80]);
            await qr.stop().catch(() => {});
            treasureScannerRef.current = null;
            setTreasureCameraActive(false);
            await handleScanTreasureStep({ qrToken: decodedText });
          },
          () => {}
        );
        setTimeout(() => {
          document
            .getElementById("participant-treasure-reader")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      } catch {
        setErrorMsg("Camera unavailable. Paste the IRL QR code below instead.");
        setTreasureCameraActive(false);
      }
    }
    startTreasureScanner();

    return () => {
      cancelled = true;
      if (treasureScannerRef.current) {
        treasureScannerRef.current.stop().catch(() => {});
        treasureScannerRef.current = null;
      }
    };
  }, [treasureCameraActive, handleScanTreasureStep]);

  const user = state?.user;
  const team = state?.team;
  const treasureChain = state?.treasureChain;
  const activeRansomware = state?.activeRansomware;
  const ransomwareWords = state?.ransomwareWords || [];
  const leaderboard = state?.leaderboard || [];
  const otherTeams = state?.otherTeams || [];

  useEffect(() => {
    if (!activeRansomware) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeRansomware]);

  async function handleRansomwareAction(payload: Record<string, any>) {
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/team/ransomware", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        triggerHaptic([40, 60, 80]);
        setInfoMsg(data.message || "Done!");
        setRansomGuess("");
        await fetchState();
      } else {
        setErrorMsg(data.error || "Ransomware action failed.");
      }
    } catch {
      setErrorMsg("Network error during ransomware action.");
    } finally {
      setSubmitting(false);
    }
  }
  const quests = state?.quests || [];
  const config = state?.config || {};

  if (loading) {
    return (
      <div className="h-[100dvh] w-screen flex flex-col items-center justify-center bg-background text-foreground">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          className="w-8 h-8 border-2 border-foreground border-t-transparent rounded-full"
        />
        <p className="mt-4 text-xs tracking-widest uppercase text-muted-foreground">
          {config.organizationName || "Loading Treasure Hunt..."}
        </p>
      </div>
    );
  }

  const mainQuests = quests.filter((q: any) => q.type === "MAIN_TASK");
  const sideQuests = quests.filter((q: any) => q.type === "SIDE_QUEST");

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-background text-foreground max-w-md mx-auto border-x border-border/40">
      {/* Top Native App Bar */}
      <header className="px-5 pt-4 pb-3 border-b border-border flex items-center justify-between bg-background/95 backdrop-blur">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
            <span>{config.organizationName || "Placeholder Organization"}</span>
            <span className="px-1.5 py-0.2 rounded bg-card border border-border text-[9px] font-mono">
              {process.env.NEXT_PUBLIC_APP_VERSION || "v1"}
            </span>
          </span>
          <h1 className="text-base font-bold tracking-tight">
            {team ? `Team ${team.name}` : config.eventTitle || "Treasure Hunt"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/leaderboard"
            aria-label="Live Scoreboard"
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground active:scale-95 transition"
          >
            <Trophy className="w-4 h-4" />
          </Link>
          {user && (user.role === "STAFF" || user.role === "GAME_MASTER") && (
            <Link
              href="/staff"
              className="px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Scanner
            </Link>
          )}
          {user && (
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground active:scale-95 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Scrollable Viewport */}
      <main className="flex-1 native-scroll px-5 py-5">
        <AnimatePresence mode="wait">
          {/* ===============================================================
              SCREEN 1: REGISTRATION & SIGN IN
             =============================================================== */}
          {!state?.authenticated && (
            <motion.div
              key="auth-screen"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="space-y-6"
            >
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold tracking-tight">
                  {authMode === "register"
                    ? "Create Your Account"
                    : "Welcome Back"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {config.eventSubtitle ||
                    "Sign in with your school email to join the hunt."}
                </p>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-card border border-border">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setAuthMode("register");
                    setErrorMsg("");
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    authMode === "register"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  New Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setAuthMode("login");
                    setErrorMsg("");
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    authMode === "login"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Sign In
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === "register" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Placeholder Student Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="you@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-foreground/30 bg-card text-xs font-medium">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-50"
                >
                  {submitting
                    ? "Please wait..."
                    : authMode === "register"
                    ? "Create Account & Verify Email"
                    : "Sign In"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          )}

          {/* ===============================================================
              SCREEN 2: 6-DIGIT EMAIL VERIFICATION
             =============================================================== */}
          {state?.authenticated && !user.isVerified && (
            <motion.div
              key="verify-screen"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="space-y-6"
            >
              <div className="p-5 rounded-2xl bg-card border border-border space-y-3 text-center">
                <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center">
                  <MailCheck className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-extrabold">Verify Your Email</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  We sent a 6-digit verification code to{" "}
                  <span className="font-bold text-foreground">{user.email}</span>
                  . Enter it below to unlock your Personal Lobby QR code.
                </p>
              </div>

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) =>
                    setVerifyCode(e.target.value.replace(/\D/g, ""))
                  }
                  className="w-full py-4 text-center text-3xl font-mono font-extrabold tracking-[0.4em] rounded-2xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                />

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-foreground/30 bg-card text-xs font-medium text-center">
                    {errorMsg}
                  </div>
                )}
                {infoMsg && (
                  <div className="p-3 rounded-xl border border-border bg-card text-xs font-medium text-center">
                    {infoMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || verifyCode.length < 6}
                  className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm active:scale-[0.98] transition disabled:opacity-50"
                >
                  {submitting ? "Verifying..." : "Verify Account"}
                </button>
              </form>

              <button
                type="button"
                onClick={handleResendEmail}
                className="w-full py-3 rounded-xl border border-border text-xs font-semibold flex items-center justify-center gap-2 active:scale-95 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Resend Verification Email
              </button>
            </motion.div>
          )}

          {/* ===============================================================
              SCREEN 3: PERSONAL LOBBY QR CODE (WAITING FOR GAME MASTER SCAN)
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            (!team || team.status === "ASSEMBLING") && (
              <motion.div
                key="lobby-qr-screen"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="space-y-5 text-center"
              >
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-[11px] font-bold uppercase tracking-wider">
                    Step 1 • Form Your Group
                  </span>
                  <h2 className="text-2xl font-extrabold pt-2">
                    {team
                      ? `Joined "${team.name}"!`
                      : "Your Personal Lobby QR"}
                  </h2>
                  <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                    {team
                      ? "Waiting for the Game Master to finish scanning the rest of your group..."
                      : "Group up with your teammates and show this QR code to the Game Master to create your team."}
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white text-black border-2 border-border shadow-sm mx-auto inline-block">
                  <QRCodeSVG
                    value={user.personalQrToken}
                    size={220}
                    level="M"
                    includeMargin={false}
                  />
                  <p className="mt-3 text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-600">
                    {user.name}
                  </p>
                </div>

                {team && (
                  <div className="p-4 rounded-2xl bg-card border border-border text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Teammates Scanned So Far
                      </span>
                      <span className="text-xs font-extrabold">
                        {team.members.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {team.members.map((m: any) => (
                        <div
                          key={m.id}
                          className="px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold flex items-center justify-between"
                        >
                          <span>{m.name}</span>
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

          {/* ===============================================================
              SCREEN 4: IN-APP TEAM LEADER ELECTION BALLOT
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            team &&
            team.status === "VOTING" && (
              <motion.div
                key="voting-screen"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-5"
              >
                <div className="p-5 rounded-2xl bg-card border border-border space-y-2 text-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-widest">
                    <Crown className="w-3 h-3" /> Step 2 • Team Election
                  </span>
                  <h2 className="text-2xl font-extrabold">
                    Elect Your Team Leader
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Welcome to{" "}
                    <strong className="text-foreground">
                      Team {team.name}
                    </strong>
                    ! Tap a teammate below to vote for who will be your Team
                    Leader (you may vote for yourself).
                  </p>
                </div>

                <div className="space-y-2.5">
                  {team.members.map((member: any) => {
                    const isSelected = user.votedForId === member.id;
                    const votesForMember = team.members.filter(
                      (m: any) => m.votedForId === member.id
                    ).length;

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => handleVoteLeader(member.id)}
                        className={`w-full p-4 rounded-2xl border text-left transition flex items-center justify-between active:scale-[0.98] ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-card-foreground border-border"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm flex items-center gap-2">
                            {member.name}
                            {member.id === user.id && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full border border-current uppercase">
                                You
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-xs mt-0.5 ${
                              isSelected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            }`}
                          >
                            {member.votedForId
                              ? "Has cast their vote"
                              : "Waiting to vote..."}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg border border-current">
                            {votesForMember} vote{votesForMember === 1 ? "" : "s"}
                          </span>
                          {isSelected && <UserCheck className="w-5 h-5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-card border border-border text-center text-xs text-muted-foreground">
                  {
                    team.members.filter((m: any) => Boolean(m.votedForId))
                      .length
                  }{" "}
                  of {team.members.length} teammates have voted. The hunt begins
                  automatically once all votes are in!
                </div>
              </motion.div>
            )}

          {/* ===============================================================
              SCREEN 5: FINAL TREASURE UNLOCKED (COMPLETED)
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            team &&
            team.status === "COMPLETED" && (
              <motion.div
                key="completed-screen"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-6"
              >
                <div className="w-20 h-20 rounded-3xl bg-primary text-primary-foreground mx-auto flex items-center justify-center shadow-lg">
                  <Trophy className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    Game Master Validated
                  </span>
                  <h2 className="text-3xl font-extrabold">
                    Treasure Unlocked!
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Team <strong className="text-foreground">{team.name}</strong>{" "}
                    finished with{" "}
                    <strong className="text-foreground">
                      {team.points} Points
                    </strong>
                    !
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-card border-2 border-primary text-left space-y-2">
                  <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Final Treasure Clue & Access
                  </div>
                  <p className="text-base font-bold leading-relaxed">
                    {config?.finalTreasureClue}
                  </p>
                </div>
              </motion.div>
            )}

          {/* ===============================================================
              SCREEN 6: ACTIVE HUNT DASHBOARD (ACTIVE or READY_FINAL)
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            team &&
            (team.status === "ACTIVE" || team.status === "READY_FINAL") && (
              <motion.div
                key="active-dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-5 pb-16"
              >
                {/* Live Team Progression Header Card */}
                <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        {team.leaderId === user.id ? (
                          <>
                            <Crown className="w-3.5 h-3.5" /> You are Team Leader
                          </>
                        ) : (
                          <>
                            <Users className="w-3.5 h-3.5" /> Leader:{" "}
                            {team.members.find(
                              (m: any) => m.id === team.leaderId
                            )?.name || "Elected"}
                          </>
                        )}
                      </span>
                      <div className="text-lg font-extrabold mt-0.5">
                        Team Progression
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black">{team.points}</span>
                      <span className="text-xs text-muted-foreground font-bold block">
                        / {config?.targetPointsForTreasure || 45} PTS
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (team.points /
                              (config?.targetPointsForTreasure || 45)) *
                              100
                          )
                        )}%`,
                      }}
                      transition={{ type: "spring", stiffness: 80, damping: 18 }}
                      className="h-full bg-primary rounded-full"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Main Tasks:{" "}
                      {
                        team.completions.filter(
                          (c: any) => c.quest?.type === "MAIN_TASK"
                        ).length
                      }{" "}
                      / {mainQuests.length} • Side Quests:{" "}
                      {
                        team.completions.filter(
                          (c: any) => c.quest?.type === "SIDE_QUEST"
                        ).length
                      }
                    </span>
                    <span className="font-bold text-foreground">
                      {team.status === "READY_FINAL"
                        ? "Ready for Finale!"
                        : "Hunt Active"}
                    </span>
                  </div>
                </div>

                {/* LIVE ADMIN BROADCAST BANNER */}
                {config.broadcastMessage && (
                  <div className="p-3.5 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{config.broadcastMessage}</span>
                  </div>
                )}

                {/* ACTIVE RANSOMWARE LOCK OVERLAY */}
                {activeRansomware && (
                  <div className="p-5 rounded-3xl border-2 border-foreground bg-card space-y-3 shadow-lg">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest">
                        Ransomware Lock • From {activeRansomware.attackerTeamName}
                      </span>
                      <span className="font-mono text-base font-black">
                        {(() => {
                          const s = Math.max(
                            0,
                            Math.floor(
                              (new Date(activeRansomware.expiresAt).getTime() -
                                nowMs) /
                                1000
                            )
                          );
                          return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
                        })()}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Crack this encrypted Club Word with <strong>0 clues</strong> before time runs out to keep your points &amp; penalize the attacker! Each clue transfers points to them.
                    </p>

                    <div className="p-3.5 rounded-2xl bg-background border border-border font-mono text-sm font-black tracking-wider text-center break-all">
                      {activeRansomware.encryptedText}
                    </div>

                    {activeRansomware.clues?.length > 0 && (
                      <div className="space-y-1">
                        {activeRansomware.clues.map((c: string, i: number) => (
                          <div
                            key={i}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-muted"
                          >
                            {c}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={ransomGuess}
                        onChange={(e) => setRansomGuess(e.target.value)}
                        placeholder="Enter decrypted word..."
                        className="flex-1 px-3 py-2.5 rounded-xl border border-border bg-background text-xs font-bold uppercase outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        disabled={submitting || !ransomGuess.trim()}
                        onClick={() =>
                          handleRansomwareAction({
                            action: "SOLVE",
                            guess: ransomGuess,
                          })
                        }
                        className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold disabled:opacity-50"
                      >
                        Decrypt
                      </button>
                    </div>

                    {activeRansomware.cluesUsed < 3 && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          handleRansomwareAction({ action: "USE_CLUE" })
                        }
                        className="w-full py-2 rounded-xl border border-border bg-background text-[11px] font-bold"
                      >
                        Request Clue #{activeRansomware.cluesUsed + 1} (-
                        {config.ransomwareClueCost ?? 4} pts to attacker)
                      </button>
                    )}
                  </div>
                )}

                {/* TAB 1: QR CODE VIEW */}
                {activeTab === "qr" && (
                  <div className="space-y-5 text-center">
                    {team.status === "READY_FINAL" &&
                      treasureChain &&
                      !treasureChain.released && (
                        <div className="p-4 rounded-2xl bg-card border-2 border-primary text-xs font-bold">
                          Threshold reached! Your team is qualified for the Final
                          Treasure Hunt—keep earning points &amp; wait for the
                          Game Master to release Clue #1 on all phones!
                        </div>
                      )}

                    {team.status === "READY_FINAL" &&
                      treasureChain &&
                      treasureChain.released &&
                      !treasureChain.completedAllSteps &&
                      treasureChain.currentStep && (
                        <div className="p-5 rounded-3xl bg-card border-2 border-primary text-left space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold uppercase tracking-widest">
                              <Sparkles className="w-3 h-3" /> Final Treasure
                              Hunt • Clue {treasureChain.currentStepIndex + 1}/
                              {treasureChain.totalSteps}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(15);
                                setTreasureCameraActive(!treasureCameraActive);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              {treasureCameraActive ? "Stop" : "Scan IRL QR"}
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="text-base font-black">
                              {treasureChain.currentStep.title}
                            </h3>
                            <p className="text-sm font-semibold leading-relaxed p-3.5 rounded-2xl bg-background border border-border">
                              {treasureChain.currentStep.riddleText}
                            </p>
                          </div>

                          {treasureCameraActive && (
                            <div className="rounded-xl overflow-hidden border border-border bg-background">
                              <div
                                id="participant-treasure-reader"
                                className="w-full"
                              />
                            </div>
                          )}

                          {treasureChain.currentStep.hasAnswer && (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={treasureAnswerInput}
                                onChange={(e) =>
                                  setTreasureAnswerInput(e.target.value)
                                }
                                placeholder="Enter cypher answer..."
                                className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-primary"
                              />
                              <button
                                type="button"
                                disabled={
                                  submitting || !treasureAnswerInput.trim()
                                }
                                onClick={() =>
                                  handleScanTreasureStep({
                                    answer: treasureAnswerInput,
                                  })
                                }
                                className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold disabled:opacity-50"
                              >
                                Submit
                              </button>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={treasureTokenInput}
                              onChange={(e) =>
                                setTreasureTokenInput(e.target.value)
                              }
                              placeholder="Or paste IRL EMSI1... QR code"
                              className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-primary"
                            />
                            <button
                              type="button"
                              disabled={
                                submitting || !treasureTokenInput.trim()
                              }
                              onClick={() =>
                                handleScanTreasureStep({
                                  qrToken: treasureTokenInput,
                                })
                              }
                              className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-bold disabled:opacity-50"
                            >
                              Verify
                            </button>
                          </div>
                        </div>
                      )}

                    {team.status === "READY_FINAL" &&
                      (!treasureChain || treasureChain.completedAllSteps) &&
                      team.leaderId === user.id &&
                      team.teamLeaderFinalQrToken && (
                        <div className="p-5 rounded-3xl bg-primary text-primary-foreground space-y-4">
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-background text-foreground text-[10px] font-extrabold uppercase tracking-widest">
                              <Crown className="w-3 h-3" /> Team Leader Master QR
                            </span>
                            <h3 className="text-xl font-extrabold">
                              Present to Game Master!
                            </h3>
                            <p className="text-xs opacity-80">
                              Your team completed all requirements! Show this
                              Master Team QR code to the Game Master to unlock
                              the Final Treasure.
                            </p>
                          </div>
                          <div className="p-5 rounded-2xl bg-white text-black inline-block mx-auto">
                            <QRCodeSVG
                              value={team.teamLeaderFinalQrToken}
                              size={210}
                              level="M"
                            />
                          </div>
                        </div>
                      )}

                    {team.status === "READY_FINAL" &&
                      (!treasureChain || treasureChain.completedAllSteps) &&
                      team.leaderId !== user.id && (
                        <div className="p-4 rounded-2xl bg-card border-2 border-primary text-xs font-bold">
                          All required tasks complete! Go with your Team Leader (
                          {
                            team.members.find((m: any) => m.id === team.leaderId)
                              ?.name
                          }
                          ) to present the Master Team QR code to the Game
                          Master!
                        </div>
                      )}

                    <div className="p-5 rounded-3xl bg-card border border-border space-y-3">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                          Station & Side Quest Pass
                        </span>
                        <h3 className="text-lg font-extrabold">
                          My Activity QR Code
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Show this to the Staff at your current Task Stand or
                          Side Quest once you finish the challenge.
                        </p>
                      </div>

                      <div className="p-5 rounded-2xl bg-white text-black inline-block mx-auto border border-border">
                        <QRCodeSVG
                          value={user.personalQrToken}
                          size={200}
                          level="M"
                        />
                      </div>

                      <div className="text-xs font-semibold">
                        Currently Assigned:{" "}
                        <span className="font-extrabold underline">
                          {quests.find(
                            (q: any) => q.id === user.assignedQuestId
                          )?.title || "Tap 'Missions' below to pick a task"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: PARALLEL MAIN TASKS & 1-2 MEMBER SIDE QUESTS */}
                {activeTab === "tasks" && (
                  <div className="space-y-5">
                    {errorMsg && (
                      <div className="p-3 rounded-xl border border-foreground bg-card text-xs font-semibold">
                        {errorMsg}
                      </div>
                    )}

                    {/* Paper Cypher QR Scanner */}
                    <div className="p-4 rounded-2xl border-2 border-primary bg-card space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                            <QrCode className="w-4 h-4" />
                            Scan Paper Cypher QR
                          </h3>
                          <p className="text-[11px] text-muted-foreground">
                            Cracked a paper cypher? Scan its QR code here to reveal where to go on campus.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(15);
                            setCypherCameraActive(!cypherCameraActive);
                          }}
                          className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1.5 shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {cypherCameraActive ? "Stop" : "Scan"}
                        </button>
                      </div>

                      {cypherCameraActive && (
                        <div className="rounded-xl overflow-hidden border border-border bg-background">
                          <div id="participant-cypher-reader" className="w-full" />
                        </div>
                      )}

                      {unlockedBanner && (
                        <div className="p-3 rounded-xl bg-primary text-primary-foreground space-y-1">
                          <p className="text-[11px] font-extrabold uppercase tracking-wider">
                            Campus Location Unlocked: {unlockedBanner.title}
                          </p>
                          <p className="text-sm font-black flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 shrink-0" />
                            {unlockedBanner.standLocation}
                          </p>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={cypherTokenInput}
                          onChange={(e) => setCypherTokenInput(e.target.value)}
                          placeholder="Or paste EMSI1... cypher code"
                          className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          disabled={submitting || !cypherTokenInput.trim()}
                          onClick={() => handleScanCypher(cypherTokenInput)}
                          className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-bold disabled:opacity-50"
                        >
                          Unlock
                        </button>
                      </div>
                    </div>

                    {/* Main Task Stands */}
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-base font-extrabold">
                          Main Task Stands ({mainQuests.length})
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Divide your team across stands and get scanned by
                          Station Staff.
                        </p>
                      </div>
                      {mainQuests.map((quest: any) => {
                        const completed = team.completions.some(
                          (c: any) => c.questId === quest.id
                        );
                        const assignedMembers = team.members.filter(
                          (m: any) => m.assignedQuestId === quest.id
                        );
                        const isAssignedToMe =
                          user.assignedQuestId === quest.id;

                        return (
                          <div
                            key={quest.id}
                            className={`p-4 rounded-2xl border transition space-y-3 ${
                              completed
                                ? "bg-card/50 border-border opacity-75"
                                : isAssignedToMe
                                ? "bg-card border-2 border-primary"
                                : "bg-card border-border"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md bg-muted text-foreground">
                                  Main Task • Max {quest.maxAssignees} Assigned
                                </span>
                                <h4 className="font-extrabold text-sm mt-1.5">
                                  {quest.title}
                                </h4>
                              </div>
                              <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-primary text-primary-foreground shrink-0">
                                +{quest.basePoints} PTS
                              </span>
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {quest.description}
                            </p>

                            {quest.isUnlocked && quest.standLocation ? (
                              <div className="text-[11px] font-bold text-foreground flex items-center gap-1 bg-muted/60 px-2.5 py-1.5 rounded-lg">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                Campus Location: {quest.standLocation}
                              </div>
                            ) : (
                              <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                Location locked — scan paper Cypher QR to reveal where to go
                              </div>
                            )}

                            {assignedMembers.length > 0 && !completed && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {assignedMembers.map((m: any) => (
                                  <span
                                    key={m.id}
                                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-background border border-border"
                                  >
                                    {m.name}
                                  </span>
                                ))}
                              </div>
                            )}

                            {completed ? (
                              <div className="py-2 px-3 rounded-xl bg-background border border-border text-xs font-extrabold flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                Completed by Team
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAssignQuest(
                                    isAssignedToMe ? null : quest.id
                                  )
                                }
                                className={`w-full py-2.5 rounded-xl text-xs font-bold transition active:scale-[0.98] ${
                                  isAssignedToMe
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-background border border-border text-foreground"
                                }`}
                              >
                                {isAssignedToMe
                                  ? "Assigned to You (Tap to Leave)"
                                  : "I'll Take This Task"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* 1-2 Member Side Quests */}
                    <div className="space-y-3 pt-2 border-t border-border">
                      <div>
                        <h3 className="text-base font-extrabold">
                          Side Quests (1–2 Members Bonus Progression)
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Send 1 or 2 members to complete a Side Quest and boost
                          your team&apos;s progression!
                        </p>
                      </div>
                      {sideQuests.map((quest: any) => {
                        const completed = team.completions.some(
                          (c: any) => c.questId === quest.id
                        );
                        const assignedMembers = team.members.filter(
                          (m: any) => m.assignedQuestId === quest.id
                        );
                        const isAssignedToMe =
                          user.assignedQuestId === quest.id;

                        return (
                          <div
                            key={quest.id}
                            className={`p-4 rounded-2xl border transition space-y-3 ${
                              completed
                                ? "bg-card/50 border-border opacity-75"
                                : isAssignedToMe
                                ? "bg-card border-2 border-primary"
                                : "bg-card border-border"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md bg-muted text-foreground">
                                  Side Quest • Max {quest.maxAssignees} Members
                                </span>
                                <h4 className="font-extrabold text-sm mt-1.5">
                                  {quest.title}
                                </h4>
                              </div>
                              <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-primary text-primary-foreground shrink-0">
                                +{quest.basePoints} PTS
                              </span>
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {quest.description}
                            </p>

                            {quest.isUnlocked && quest.standLocation ? (
                              <div className="text-[11px] font-bold text-foreground flex items-center gap-1 bg-muted/60 px-2.5 py-1.5 rounded-lg">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                Campus Location: {quest.standLocation}
                              </div>
                            ) : (
                              <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                Location locked — scan paper Cypher QR to reveal where to go
                              </div>
                            )}

                            {assignedMembers.length > 0 && !completed && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {assignedMembers.map((m: any) => (
                                  <span
                                    key={m.id}
                                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-background border border-border"
                                  >
                                    {m.name}
                                  </span>
                                ))}
                              </div>
                            )}

                            {completed ? (
                              <div className="py-2 px-3 rounded-xl bg-background border border-border text-xs font-extrabold flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                Side Quest Completed!
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAssignQuest(
                                    isAssignedToMe ? null : quest.id
                                  )
                                }
                                className={`w-full py-2.5 rounded-xl text-xs font-bold transition active:scale-[0.98] ${
                                  isAssignedToMe
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-background border border-border text-foreground"
                                }`}
                              >
                                {isAssignedToMe
                                  ? "Embarking on Side Quest (Tap to Leave)"
                                  : "Join Side Quest"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 3: LIVE SCOREBOARD, RANSOMWARE & PVP CHALLENGES */}
                {activeTab === "duel" && (
                  <div className="space-y-4">
                    {/* Live Scoreboard */}
                    <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                          <Trophy className="w-4 h-4" /> Live Scoreboard
                        </h3>
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {leaderboard.length} Active Teams
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {leaderboard.map((t: any, idx: number) => (
                          <div
                            key={t.id}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs ${
                              t.id === team.id
                                ? "bg-primary text-primary-foreground font-extrabold"
                                : "bg-background border border-border font-bold"
                            }`}
                          >
                            <span>
                              #{idx + 1} {t.name}
                              {t.id === team.id ? " (You)" : ""}
                            </span>
                            <span>{t.points} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2-Charge Ransomware Attack Launcher (Team Leader) */}
                    <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-muted">
                            No Staff Needed • {team.ransomwareCharges ?? 0}/2 Charges Left
                          </span>
                          <h3 className="text-sm font-extrabold mt-1">
                            Launch Ransomware Attack
                          </h3>
                        </div>
                      </div>
                      {team.leaderId === user.id ? (
                        (team.ransomwareCharges ?? 0) > 0 ? (
                          <div className="space-y-2.5">
                            <select
                              value={ransomTargetId}
                              onChange={(e) => setRansomTargetId(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                            >
                              <option value="">Select Target Team...</option>
                              {otherTeams.map((t: any) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} ({t.points} pts)
                                </option>
                              ))}
                            </select>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(["CAESAR", "REVERSE", "A1Z26"] as const).map(
                                (c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => setRansomCypher(c)}
                                    className={`py-2 rounded-xl text-[11px] font-extrabold border ${
                                      ransomCypher === c
                                        ? "bg-primary text-primary-foreground border-primary"
                                        : "bg-background border-border"
                                    }`}
                                  >
                                    {c}
                                  </button>
                                )
                              )}
                            </div>
                            <select
                              value={ransomWordId}
                              onChange={(e) => setRansomWordId(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                            >
                              <option value="">Select Club Secret Word...</option>
                              {ransomwareWords.map((w: any) => (
                                <option key={w.id} value={w.id}>
                                  {w.word} ({w.category})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={
                                submitting || !ransomTargetId || !ransomWordId
                              }
                              onClick={() =>
                                handleRansomwareAction({
                                  action: "LAUNCH",
                                  targetTeamId: ransomTargetId,
                                  cypherType: ransomCypher,
                                  wordId: ransomWordId,
                                })
                              }
                              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold disabled:opacity-50"
                            >
                              Lock Target&apos;s Points (5 Min Timer)
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Your team has used both Ransomware Attack charges.
                          </p>
                        )
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Only your elected Team Leader can launch Ransomware Attacks.
                        </p>
                      )}
                    </div>

                    <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full bg-primary text-primary-foreground">
                        Team-vs-Team Challenge
                      </span>
                      <h3 className="text-lg font-extrabold pt-1">
                        High-Stakes Progression Duel
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {config.duelRulesDescription}
                      </p>
                      <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                        <div className="p-2.5 rounded-xl bg-background border border-border">
                          <div className="text-[10px] text-muted-foreground font-bold uppercase">
                            Challenger Win
                          </div>
                          <div className="text-sm font-black mt-0.5">
                            +{Math.round(wagerPoints * (config.duelChallengerWinMultiplier || 1))} PTS
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-background border border-border">
                          <div className="text-[10px] text-muted-foreground font-bold uppercase">
                            Challenger Loss
                          </div>
                          <div className="text-sm font-black mt-0.5">
                            -{Math.round(wagerPoints * (config.duelChallengerLossPenalty || 1))} PTS
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-background border border-border">
                          <div className="text-[10px] text-muted-foreground font-bold uppercase">
                            Defender Win
                          </div>
                          <div className="text-sm font-black mt-0.5">
                            +{Math.round(wagerPoints * (config.duelDefenderWinMultiplier || 2))} PTS
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Team Duel QR Card */}
                    {team.teamDuelQrToken && (
                      <div className="p-4 rounded-2xl bg-card border border-border text-center space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
                          Team Duel QR Code (Show to Referee Staff)
                        </span>
                        <div className="p-4 rounded-2xl bg-white text-black inline-block mx-auto">
                          <QRCodeSVG
                            value={team.teamDuelQrToken}
                            size={160}
                            level="M"
                          />
                        </div>
                      </div>
                    )}

                    {/* Team Leader Challenge Initiation Form */}
                    {team.leaderId === user.id && (
                      <form
                        onSubmit={handleInitiateChallenge}
                        className="p-4 rounded-2xl bg-card border-2 border-primary space-y-3"
                      >
                        <div className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                          <Crown className="w-4 h-4" /> Team Leader: Issue a
                          Challenge
                        </div>

                        {errorMsg && (
                          <div className="p-2.5 rounded-xl bg-background border border-foreground text-xs font-bold">
                            {errorMsg}
                          </div>
                        )}
                        {infoMsg && (
                          <div className="p-2.5 rounded-xl bg-background border border-primary text-xs font-bold">
                            {infoMsg}
                          </div>
                        )}

                        <div>
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Select Rival Team to Challenge
                          </label>
                          <select
                            required
                            value={defenderTeamId}
                            onChange={(e) => setDefenderTeamId(e.target.value)}
                            className="w-full mt-1 px-3 py-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                          >
                            <option value="">-- Choose Target Team --</option>
                            {otherTeams.map((ot: any) => (
                              <option key={ot.id} value={ot.id}>
                                Team {ot.name} ({ot.points} PTS)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] font-bold text-muted-foreground">
                              Challenge Title / Activity
                            </label>
                            <input
                              type="text"
                              placeholder="Placeholder Duel"
                              value={challengeTitle}
                              onChange={(e) =>
                                setChallengeTitle(e.target.value)
                              }
                              className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-muted-foreground">
                              Wager Points
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={wagerPoints}
                              onChange={(e) =>
                                setWagerPoints(Number(e.target.value))
                              }
                              className="w-full mt-1 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold active:scale-95 transition"
                        >
                          Launch Team Challenge
                        </button>
                      </form>
                    )}

                    {/* Duel History */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Team Challenge Log
                      </h4>
                      {team.duelsInitiated.length === 0 &&
                      team.duelsDefended.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-card border border-border text-xs text-muted-foreground text-center">
                          No team challenges recorded yet.
                        </div>
                      ) : (
                        [...team.duelsInitiated, ...team.duelsDefended].map(
                          (d: any) => (
                            <div
                              key={d.id}
                              className="p-3.5 rounded-xl bg-card border border-border text-xs flex items-center justify-between"
                            >
                              <div>
                                <div className="font-bold">
                                  {d.challengeTitle || "Team Challenge"} •{" "}
                                  {d.challenger?.name || "Challenger"} vs{" "}
                                  {d.defender?.name || "Defender"}
                                </div>
                                <div className="text-muted-foreground">
                                  Wager: {d.wagerPoints} PTS • Status:{" "}
                                  <strong>{d.status.replace("_", " ")}</strong>
                                </div>
                              </div>
                              <span className="font-extrabold text-right">
                                {d.status === "PENDING"
                                  ? "Awaiting Referee"
                                  : d.status === "CHALLENGER_WON"
                                  ? `Challenger +${d.challengerWinReward}`
                                  : d.status === "DEFENDER_WON"
                                  ? `Defender +${d.defenderWinReward}`
                                  : "Cancelled"}
                              </span>
                            </div>
                          )
                        )
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
        </AnimatePresence>
      </main>

      {/* Native Mobile Bottom Navigation Bar */}
      {state?.authenticated &&
        user?.isVerified &&
        team &&
        (team.status === "ACTIVE" || team.status === "READY_FINAL") && (
          <nav className="border-t border-border bg-background/95 backdrop-blur px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setActiveTab("qr");
              }}
              className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                activeTab === "qr"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <QrCode className="w-4 h-4" />
              My QR
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setActiveTab("tasks");
              }}
              className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                activeTab === "tasks"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Compass className="w-4 h-4" />
              Missions
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setActiveTab("duel");
              }}
              className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                activeTab === "duel"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Trophy className="w-4 h-4" />
              Scoreboard
            </button>
          </nav>
        )}
    </div>
  );
}
