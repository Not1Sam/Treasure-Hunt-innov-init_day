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
  Skull,
  Eye,
  EyeOff,
} from "lucide-react";
import Link from "next/link";
import { triggerHaptic, useScreenWakeLock } from "@/lib/native-pwa";
import InstallPwaBanner from "@/components/InstallPwaBanner";

export default function ParticipantPWA() {
  const [state, setState] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [customTeamName, setCustomTeamName] = useState("");

  // Active dashboard tab (Left: team, Middle: qr, Right: leaderboard)
  const [activeTab, setActiveTab] = useState<"team" | "qr" | "leaderboard">("qr");

  // Interactive Leaderboard target selection & ATTACK modal
  const [selectedTargetTeam, setSelectedTargetTeam] = useState<{
    id: string;
    name: string;
    points: number;
  } | null>(null);
  const [attackModalOpen, setAttackModalOpen] = useState(false);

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

  // Campus QR (Golden Ticket / Easter Egg) scanner state
  const [campusCameraActive, setCampusCameraActive] = useState(false);
  const campusScannerRef = useRef<any>(null);
  const [trollPopup, setTrollPopup] = useState<{
    title: string;
    message: string;
  } | null>(null);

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

    const rawEmail = (emailInputRef.current?.value || "").trim().toLowerCase();
    if (!rawEmail || !rawEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      setSubmitting(false);
      return;
    }

    try {
      const endpoint =
        authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: rawEmail,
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

  async function handleSetTeamName(e: React.FormEvent) {
    e.preventDefault();
    if (!customTeamName.trim()) return;
    triggerHaptic(25);
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/team/name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamName: customTeamName.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        triggerHaptic([40, 70, 40]);
        setCustomTeamName("");
        setInfoMsg(data.message || "Team name locked in!");
        await fetchState();
      } else {
        setErrorMsg(data.error || "Could not set team name.");
      }
    } catch {
      setErrorMsg("Network error.");
    } finally {
      setSubmitting(false);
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
          if (data.kind === "EASTER_EGG" || data.kind === "ENVELOPE") {
            triggerHaptic([60, 40, 60]);
            setTrollPopup({
              title:
                data.kind === "ENVELOPE"
                  ? `Hidden Envelope! (+${data.bonusPoints} pts)`
                  : data.title || "Easter Egg!",
              message: data.message || "Nice try!",
            });
            if (data.kind === "ENVELOPE") {
              await fetchState();
            }
          } else {
            triggerHaptic([50, 70, 90]);
            setInfoMsg(data.message || "Clue unlocked!");
            setTreasureTokenInput("");
            setTreasureAnswerInput("");
            await fetchState();
          }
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

  const handleScanCampusQr = useCallback(
    async (qrToken: string) => {
      setErrorMsg("");
      setInfoMsg("");
      setSubmitting(true);
      try {
        const res = await fetch("/api/team/scan-campus-qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qrToken }),
        });
        const data = await res.json();
        if (res.ok) {
          if (data.kind === "EASTER_EGG" || data.kind === "ENVELOPE") {
            triggerHaptic([60, 40, 60]);
            setTrollPopup({
              title:
                data.kind === "ENVELOPE"
                  ? `Hidden Envelope! (+${data.bonusPoints} pts)`
                  : data.title || "Easter Egg!",
              message: data.message || "Nice try!",
            });
            if (data.kind === "ENVELOPE") {
              await fetchState();
            }
          } else {
            triggerHaptic([50, 70, 120]);
            setInfoMsg(data.message || "Golden Ticket verified!");
            await fetchState();
          }
        } else {
          setErrorMsg(data.error || "Could not verify QR code.");
        }
      } catch {
        setErrorMsg("Network error while verifying Campus QR.");
      } finally {
        setSubmitting(false);
      }
    },
    [fetchState]
  );

  useEffect(() => {
    if (!campusCameraActive) {
      if (campusScannerRef.current) {
        campusScannerRef.current.stop().catch(() => {});
        campusScannerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    async function startCampusScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode("participant-campus-reader");
        campusScannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText: string) => {
            triggerHaptic([40, 60, 80]);
            await qr.stop().catch(() => {});
            campusScannerRef.current = null;
            setCampusCameraActive(false);
            await handleScanCampusQr(decodedText);
          },
          () => {}
        );
        setTimeout(() => {
          document
            .getElementById("participant-campus-reader")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      } catch {
        setErrorMsg("Camera unavailable on this device.");
        setCampusCameraActive(false);
      }
    }
    startCampusScanner();

    return () => {
      cancelled = true;
      if (campusScannerRef.current) {
        campusScannerRef.current.stop().catch(() => {});
        campusScannerRef.current = null;
      }
    };
  }, [campusCameraActive, handleScanCampusQr]);

  const user = state?.user;
  const team = state?.team;
  const treasureChain = state?.treasureChain;
  const activeRansomware = state?.activeRansomware;
  const ransomwareWords = state?.ransomwareWords || [];
  const leaderboard = state?.leaderboard || [];
  const otherTeams = state?.otherTeams || [];

  useEffect(() => {
    if (!activeRansomware) return;
    triggerHaptic([300, 120, 300, 120, 500]);
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    const vib = setInterval(() => {
      triggerHaptic([250, 120, 250]);
    }, 2500);
    return () => {
      clearInterval(t);
      clearInterval(vib);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(0);
        } catch {}
      }
    };
  }, [activeRansomware?.id]);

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
    <div
      className={`relative h-[100dvh] w-screen overflow-hidden flex flex-col text-foreground max-w-md mx-auto border-x transition-colors duration-300 ${
        activeRansomware
          ? "bg-red-950 border-red-500/70"
          : "bg-background border-border/40"
      }`}
    >
      {activeRansomware && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-red-600/20 animate-pulse z-0"
        />
      )}
      {/* Top Native App Bar */}
      <header
        className={`relative z-10 px-5 pt-4 pb-3 border-b flex items-center justify-between backdrop-blur transition-colors duration-300 ${
          activeRansomware
            ? "bg-red-950/95 border-red-500/50"
            : "bg-background/95 border-border"
        }`}
      >
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
            <span className="truncate">
              {config.organizationName || "Placeholder Organization"}
            </span>
          </span>
          <h1 className="text-base font-bold tracking-tight truncate">
            {team ? `Team ${team.name}` : config.eventTitle || "Treasure Hunt"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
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

      <InstallPwaBanner />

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
              className="space-y-4 pb-[45vh]"
            >
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold tracking-tight">
                  {authMode === "register"
                    ? "Create Your Account"
                    : "Welcome Back"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {config.eventSubtitle ||
                    "Sign in with your email to join the hunt."}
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

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === "register" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onFocus={(e) => {
                        const el = e.currentTarget;
                        setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 180);
                      }}
                      className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email Address
                  </label>
                  <input
                    ref={emailInputRef}
                    type="text"
                    required
                    defaultValue=""
                    placeholder="you@gmail.com"
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 180);
                    }}
                    className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  {authMode === "register" && (
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      Use a personal email (e.g. Gmail). Avoid Outlook /{" "}
                      <code>@emsi-edu.ma</code> if possible as Outlook may block verification codes (an Admin can verify you manually if needed).
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={(e) => {
                        const el = e.currentTarget;
                        setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 180);
                      }}
                      className="w-full px-4 py-3 pr-12 rounded-xl bg-card border border-border text-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(10);
                        setShowPassword((v) => !v);
                      }}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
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
              SCREEN 4B: LEADER CHOOSES TEAM NAME (NAMING)
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            team &&
            team.status === "NAMING" && (
              <motion.div
                key="naming-screen"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5 py-4"
              >
                <div className="p-5 rounded-3xl bg-card border-2 border-primary space-y-3 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center">
                    <Crown className="w-6 h-6" />
                  </div>
                  {team.leaderId === user.id ? (
                    <>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary block">
                        You Are Elected Team Leader!
                      </span>
                      <h2 className="text-2xl font-black">Name Your Team</h2>
                      <p className="text-xs text-muted-foreground">
                        Only you can submit your team&apos;s name. Once submitted, the full app unlocks for all members!
                      </p>
                      {errorMsg && (
                        <div className="p-3 rounded-xl border border-red-500 bg-red-950/30 text-xs font-bold text-left">
                          {errorMsg}
                        </div>
                      )}
                      <form onSubmit={handleSetTeamName} className="space-y-3 pt-2 text-left">
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={32}
                          placeholder="Enter your custom team name..."
                          value={customTeamName}
                          onChange={(e) => setCustomTeamName(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm font-bold outline-none focus:border-primary"
                        />
                        <button
                          type="submit"
                          disabled={submitting || customTeamName.trim().length < 2}
                          className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground text-sm font-extrabold disabled:opacity-50"
                        >
                          {submitting ? "Unlocking App..." : "Confirm Name & Unlock App"}
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary block">
                        Leader Elected!
                      </span>
                      <h2 className="text-xl font-black">
                        Waiting for Team Name
                      </h2>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Your Team Leader (
                        <strong className="text-foreground">
                          {team.members?.find((m: any) => m.id === team.leaderId)
                            ?.name || "Leader"}
                        </strong>
                        ) is entering your team name now. The app will unlock automatically!
                      </p>
                    </>
                  )}
                </div>
              </motion.div>
            )}

          {/* ===============================================================
              SCREEN 5: GOLDEN TICKET WINNER PAGE (COMPLETED)
             =============================================================== */}
          {state?.authenticated &&
            user.isVerified &&
            team &&
            team.status === "COMPLETED" && (
              <motion.div
                key="completed-screen"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="fixed inset-0 z-50 min-h-[100dvh] w-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 flex flex-col items-center justify-center p-6 text-center overflow-y-auto"
              >
                <div className="w-full max-w-sm space-y-6">
                  <div className="w-24 h-24 rounded-3xl bg-amber-950 text-yellow-300 mx-auto flex items-center justify-center shadow-2xl">
                    <Crown className="w-12 h-12" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block px-3.5 py-1 rounded-full bg-amber-950 text-yellow-300 text-[11px] font-black uppercase tracking-widest">
                      Golden Ticket Winner
                    </span>
                    <h2 className="text-4xl font-black tracking-tight pt-1">
                      GOLDEN TICKET!
                    </h2>
                    <p className="text-base font-bold text-amber-950/90">
                      Team <strong>{team.name}</strong> unlocked the Final Treasure with{" "}
                      <strong>{team.points} Points</strong>!
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-amber-950/15 border border-amber-950/25 text-left space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" /> Winner Pass
                    </div>
                    <p className="text-base font-extrabold leading-relaxed">
                      {config?.finalTreasureClue ||
                        "Congratulations! You found the Golden Ticket!"}
                    </p>
                  </div>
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
                      Completed Stands:{" "}
                      {
                        team.completions.filter(
                          (c: any) => c.quest?.type === "MAIN_TASK"
                        ).length
                      }{" "}
                      / {mainQuests.length}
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

                {errorMsg && (
                  <div className="p-3 rounded-xl border border-red-500 bg-red-950/30 text-xs font-bold">
                    {errorMsg}
                  </div>
                )}
                {infoMsg && (
                  <div className="p-3 rounded-xl border border-primary bg-card text-xs font-bold">
                    {infoMsg}
                  </div>
                )}

                {/* ACTIVE RANSOMWARE LOCK OVERLAY */}
                {activeRansomware && (
                  <div className="relative z-10 p-5 rounded-3xl border-2 border-red-500 bg-red-900/60 space-y-3 shadow-xl shadow-red-600/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-widest animate-pulse">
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

                    <p className="text-xs text-red-100">
                      Solve the cypher before time runs out for{" "}
                      <strong>+5 pts</strong> (taken from {activeRansomware.attackerTeamName})! If time runs out, you lose <strong>HALF</strong> your points!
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
                      !treasureChain.completedAllSteps &&
                      treasureChain.currentStep && (
                        <div className="p-5 rounded-3xl bg-card border-2 border-primary text-left space-y-4 shadow-lg">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold uppercase tracking-widest">
                              <Sparkles className="w-3 h-3" /> Secret Treasure
                              Menu • Clue {treasureChain.currentStepIndex + 1}/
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
                          Team Stand Pass
                        </span>
                        <h3 className="text-lg font-extrabold">
                          Team QR Code
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Show this to the Staff at any Stand to record Winner (+15 pts) or Loser (+5 pts).
                        </p>
                      </div>

                      <div className="p-5 rounded-2xl bg-white text-black inline-block mx-auto border border-border">
                        <QRCodeSVG
                          value={team.teamQrToken || user.personalQrToken}
                          size={200}
                          level="M"
                        />
                      </div>
                    </div>

                    {/* Campus QR Scanner (Golden Ticket & Easter Eggs) */}
                    <div className="p-4 rounded-3xl bg-card border border-border space-y-3 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                            In-App Scanner Only
                          </span>
                          <h4 className="text-sm font-extrabold">
                            Scan Campus QR
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Found a Golden Ticket or hidden QR on campus? Scan it here!
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(15);
                            setCampusCameraActive(!campusCameraActive);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1.5 shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {campusCameraActive ? "Stop" : "Open Camera"}
                        </button>
                      </div>

                      {campusCameraActive && (
                        <div className="rounded-2xl overflow-hidden border border-border bg-background">
                          <div
                            id="participant-campus-reader"
                            className="w-full"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 1 (LEFT): MY TEAM & LEADER */}
                {activeTab === "team" && (
                  <div className="space-y-4">
                    <div className="p-5 rounded-3xl bg-card border border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                            Your Squad
                          </span>
                          <h3 className="text-lg font-black">{team.name}</h3>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-black">{team.points} pts</div>
                          <div className="text-[10px] font-bold text-muted-foreground">
                            {team.ransomwareCharges ?? 0}/2 Attacks Left
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground px-1">
                        Team Members ({team.members.length})
                      </h4>
                      {team.members.map((m: any) => {
                        const isLeader = team.leaderId === m.id;
                        const voteCount = team.members.filter(
                          (v: any) => v.votedForId === m.id
                        ).length;
                        return (
                          <div
                            key={m.id}
                            className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                              isLeader
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-card border-border"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              {isLeader ? (
                                <Crown className="w-4 h-4 shrink-0" />
                              ) : (
                                <Users className="w-4 h-4 shrink-0 opacity-70" />
                              )}
                              <div>
                                <div className="text-sm font-extrabold">
                                  {m.name}
                                  {m.id === user.id ? " (You)" : ""}
                                </div>
                                <div className="text-[11px] opacity-75">
                                  {isLeader ? "Elected Team Leader" : "Team Member"} •{" "}
                                  {voteCount} vote{voteCount === 1 ? "" : "s"}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 3 (RIGHT): VERTICAL LEADERBOARD & INTERACTIVE ATTACK */}
                {activeTab === "leaderboard" && (
                  <div
                    className="space-y-4 pb-20"
                    onClick={() => setSelectedTargetTeam(null)}
                  >
                    <div className="flex items-center justify-between px-1">
                      <div>
                        <h3 className="text-base font-extrabold flex items-center gap-1.5">
                          <Trophy className="w-4 h-4" /> General Standing
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          Tap any rival team to target them for a Ransomware Attack ({team.ransomwareCharges ?? 0}/2 left).
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {leaderboard.map((t: any, idx: number) => {
                        const isMine = t.id === team.id;
                        const isSelected = selectedTargetTeam?.id === t.id;
                        return (
                          <motion.div
                            key={t.id}
                            layout
                            animate={
                              isSelected
                                ? { scale: [1, 1.02, 1] }
                                : { scale: 1 }
                            }
                            transition={
                              isSelected
                                ? { repeat: Infinity, duration: 1.2, ease: "easeInOut" }
                                : { type: "spring", stiffness: 300, damping: 25 }
                            }
                            onClick={(e) => {
                              if (isMine) return;
                              e.stopPropagation();
                              triggerHaptic(15);
                              setSelectedTargetTeam(
                                isSelected
                                  ? null
                                  : { id: t.id, name: t.name, points: t.points }
                              );
                            }}
                            className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition-colors ${
                              t.status === "COMPLETED"
                                ? "bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 text-amber-950 border-yellow-200 font-black shadow-lg shadow-yellow-500/25"
                                : isMine
                                ? "bg-primary text-primary-foreground border-primary font-extrabold"
                                : isSelected
                                ? "bg-red-600 text-white border-red-400 font-extrabold shadow-lg shadow-red-950/40 cursor-pointer"
                                : "bg-card border-border font-bold cursor-pointer hover:border-primary/60"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-sm font-black w-7 shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="text-sm truncate">
                                {t.name}
                                {isMine ? " (You)" : ""}
                              </span>
                              {t.status === "COMPLETED" && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-950 text-yellow-300 text-[9px] font-black uppercase tracking-wider shrink-0">
                                  Golden Ticket
                                </span>
                              )}
                            </div>
                            <span className="text-sm font-black shrink-0">
                              {t.points} pts
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
        </AnimatePresence>
      </main>

      {/* Pop-up ATTACK Button when a rival team is selected */}
      <div className="absolute bottom-20 inset-x-0 px-5 z-40 pointer-events-none">
        <AnimatePresence mode="wait">
          {activeTab === "leaderboard" && selectedTargetTeam && !attackModalOpen && (
            <motion.div
              key={selectedTargetTeam.id}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 380, damping: 24 }}
              className="w-full pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic([30, 40, 30]);
                  setRansomTargetId(selectedTargetTeam.id);
                  setAttackModalOpen(true);
                }}
                className="w-full py-3.5 px-5 rounded-2xl bg-red-600 text-white border-2 border-red-300 shadow-xl flex items-center justify-center gap-2.5 text-sm font-black tracking-wide active:scale-[0.98]"
              >
                <motion.span
                  animate={{
                    y: [0, -4, 0, -3, 0],
                    rotate: [-10, 10, -10, 8, 0],
                  }}
                  transition={{ repeat: Infinity, duration: 0.7 }}
                  className="inline-flex"
                >
                  <Skull className="w-5 h-5" />
                </motion.span>
                <span>ATTACK {selectedTargetTeam.name.toUpperCase()}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Troll / Easter Egg Modal */}
      {trollPopup && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setTrollPopup(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-card border-2 border-primary p-6 space-y-4 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary">
                Campus Easter Egg
              </span>
              <h3 className="text-lg font-black">{trollPopup.title}</h3>
              <p className="text-sm font-semibold text-muted-foreground pt-1">
                {trollPopup.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTrollPopup(null)}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold"
            >
              Haha, Keep Hunting!
            </button>
          </div>
        </div>
      )}

      {/* Verify Ransomware Attack Modal */}
      <AnimatePresence>
        {attackModalOpen && selectedTargetTeam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setAttackModalOpen(false);
              setSelectedTargetTeam(null);
            }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          >
            <motion.div
              initial={{ y: 40, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-card border-2 border-red-500 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skull className="w-5 h-5 text-red-500" />
                  <h3 className="text-base font-black">
                    Attack {selectedTargetTeam.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttackModalOpen(false);
                    setSelectedTargetTeam(null);
                  }}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg border border-border"
                >
                  Cancel
                </button>
              </div>

              {(team?.ransomwareCharges ?? 0) <= 0 ? (
                <p className="text-xs text-muted-foreground">
                  Your team has used both Ransomware Attack charges.
                </p>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-muted-foreground block mb-1.5">
                      1. Choose Cypher Type
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["CAESAR", "REVERSE", "A1Z26"] as const).map((c) => (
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
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-muted-foreground block mb-1.5">
                      2. Choose Club Secret Word
                    </label>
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
                  </div>

                  <button
                    type="button"
                    disabled={submitting || !ransomWordId}
                    onClick={async () => {
                      await handleRansomwareAction({
                        action: "LAUNCH",
                        targetTeamId: selectedTargetTeam.id,
                        cypherType: ransomCypher,
                        wordId: ransomWordId,
                      });
                      setAttackModalOpen(false);
                      setSelectedTargetTeam(null);
                    }}
                    className="w-full py-3 rounded-xl bg-red-600 text-white text-xs font-black uppercase tracking-wider disabled:opacity-50"
                  >
                    Confirm &amp; Launch Attack
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Native Mobile Bottom Navigation Bar (Left: My Team, Middle: My QR, Right: Leaderboard) */}
      {state?.authenticated &&
        user?.isVerified &&
        team &&
        (team.status === "ACTIVE" || team.status === "READY_FINAL") && (
          <nav
            className={`relative z-10 border-t backdrop-blur px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2 transition-colors duration-300 ${
              activeRansomware
                ? "border-red-500/50 bg-red-950/95"
                : "border-border bg-background/95"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setSelectedTargetTeam(null);
                setActiveTab("team");
              }}
              className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                activeTab === "team"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Users className="w-4 h-4" />
              My Team
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setSelectedTargetTeam(null);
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
                setActiveTab("leaderboard");
              }}
              className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                activeTab === "leaderboard"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Trophy className="w-4 h-4" />
              Leaderboard
            </button>
          </nav>
        )}
    </div>
  );
}
