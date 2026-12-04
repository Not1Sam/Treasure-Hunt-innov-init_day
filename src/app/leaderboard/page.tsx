"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Crown,
  Medal,
  Users,
  ShieldAlert,
  Radio,
  Skull,
  Zap,
} from "lucide-react";

export default function LiveProjectorLeaderboard() {
  const [data, setData] = useState<any>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  const prevPointsRef = useRef<Record<string, number>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();

      const nextDeltas: Record<string, number> = {};
      const nextPoints: Record<string, number> = {};
      for (const t of json.teams || []) {
        nextPoints[t.id] = t.points;
        const prev = prevPointsRef.current[t.id];
        if (prev !== undefined && prev !== t.points) {
          nextDeltas[t.id] = t.points - prev;
        }
      }
      prevPointsRef.current = nextPoints;

      if (Object.keys(nextDeltas).length > 0) {
        setDeltas(nextDeltas);
        setTimeout(() => setDeltas({}), 2500);
      }
      setData(json);
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    load();
    const pollId = setInterval(load, 2000);
    const tickId = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(pollId);
      clearInterval(tickId);
    };
  }, [load]);

  const teams = data?.teams || [];
  const attacks = data?.activeAttacks || [];
  const config = data?.config || {};
  const waitingUsers = data?.waitingUsers || [];
  const preGameTeams = data?.preGameTeams || [];

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-10 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-primary animate-ping" />
            {config.organizationName || "EMSI Innovation Club"} • Live Scoreboard
          </p>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight flex items-center gap-3 mt-1">
            <Trophy className="w-8 h-8 text-primary" />
            {config.eventTitle || "RI Discovery Day"}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`px-3.5 py-1.5 rounded-full border text-xs font-extrabold uppercase tracking-wider ${
              config.gameStarted
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border"
            }`}
          >
            {config.gameStarted ? "Game Live" : "Pre-Game Lobby"}
          </span>
        </div>
      </header>

      <AnimatePresence>
        {config.broadcastMessage && (
          <motion.div
            key={config.broadcastMessage}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="p-4 rounded-2xl bg-primary text-primary-foreground flex items-center gap-3"
          >
            <Radio className="w-5 h-5 shrink-0 animate-pulse" />
            <p className="text-base md:text-lg font-black">
              {config.broadcastMessage}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {attacks.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {attacks.map((a: any) => {
              const secs = Math.max(
                0,
                Math.floor((new Date(a.expiresAt).getTime() - nowMs) / 1000)
              );
              const mins = Math.floor(secs / 60);
              const rem = secs % 60;
              return (
                <motion.div
                  key={a.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="p-4 rounded-2xl border-2 border-red-500 bg-red-950/80 text-white flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 animate-pulse" />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-red-300">
                        Active Ransomware Attack ({a.cypherType})
                      </p>
                      <p className="text-sm font-black">
                        {a.attackerTeam?.name} &rarr; {a.targetTeam?.name}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xl font-black tabular-nums text-red-200">
                    {mins}:{String(rem).padStart(2, "0")}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {!config.gameStarted ? (
        <div className="space-y-8">
          {/* Assembled Teams: Team Name | Leader + Members underneath */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black uppercase tracking-wider flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Teams Formed ({preGameTeams.length})
              </h2>
            </div>
            {preGameTeams.length === 0 ? (
              <div className="p-8 rounded-3xl border border-dashed border-border bg-card text-center text-sm text-muted-foreground">
                Waiting for teams to be assembled...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {preGameTeams.map((t: any) => {
                  const leader = (t.members || []).find(
                    (m: any) => m.id === t.leaderId
                  );
                  return (
                    <div
                      key={t.id}
                      className="p-5 rounded-3xl bg-card border-2 border-border space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                        <div className="text-base font-black tracking-tight flex items-center gap-2 flex-wrap">
                          <span>{t.name}</span>
                          <span className="text-primary font-black">|</span>
                          <span className="text-primary flex items-center gap-1 text-sm">
                            <Crown className="w-4 h-4 shrink-0" />
                            {leader ? leader.name : "Picking Leader..."}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        {(t.members || []).length === 0 ? (
                          <p className="text-xs text-muted-foreground">
                            No members scanned yet
                          </p>
                        ) : (
                          (t.members || []).map((m: any, idx: number) => (
                            <div
                              key={m.id}
                              className="px-3 py-1.5 rounded-xl bg-background border border-border/60 text-xs font-bold flex items-center justify-between"
                            >
                              <span>
                                {idx + 1}. {m.name}
                              </span>
                              {m.id === t.leaderId && (
                                <span className="text-[10px] font-extrabold uppercase text-primary">
                                  Leader
                                </span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Verified Players Waiting */}
          <section className="space-y-3">
            <h2 className="text-lg font-black uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Verified Players Waiting ({waitingUsers.length})
            </h2>
            {waitingUsers.length === 0 ? (
              <div className="p-6 rounded-2xl border border-border bg-card text-center text-xs text-muted-foreground">
                No unassigned verified players waiting right now.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {waitingUsers.map((u: any) => (
                  <div
                    key={u.id}
                    className="px-3.5 py-2.5 rounded-2xl bg-card border border-border text-xs font-extrabold truncate text-center"
                  >
                    {u.name}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="rounded-3xl border border-border bg-card overflow-hidden p-3 space-y-2">
          <div className="grid grid-cols-12 px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
            <div className="col-span-2">Rank</div>
            <div className="col-span-7">Team</div>
            <div className="col-span-3 text-right">Points</div>
          </div>

          {teams.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Waiting for teams to start the hunt...
            </div>
          ) : (
            <div className="space-y-2">
            <AnimatePresence>
              {teams.map((t: any, idx: number) => {
                const delta = deltas[t.id];
                const isFirst = idx === 0;
                const underAttack = attacks.find(
                  (a: any) => a.targetTeam?.id === t.id
                );
                const attackSecs = underAttack
                  ? Math.max(
                      0,
                      Math.floor(
                        (new Date(underAttack.expiresAt).getTime() - nowMs) /
                          1000
                      )
                    )
                  : 0;

                const RankIcon =
                  idx === 0 ? Crown : idx < 3 ? Medal : Users;

                return (
                  <motion.div
                    key={t.id}
                    layout
                    transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className={`grid grid-cols-12 items-center px-4 py-4 rounded-2xl border transition-colors ${
                      t.status === "COMPLETED"
                        ? "bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 text-amber-950 border-yellow-200 shadow-xl shadow-yellow-500/30"
                        : underAttack
                        ? "bg-red-600/90 text-white border-red-400 shadow-lg shadow-red-950/40"
                        : isFirst
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border"
                    }`}
                  >
                    <div className="col-span-2 text-2xl font-black flex items-center gap-2">
                      <RankIcon className="w-6 h-6 shrink-0" />
                      <span>#{idx + 1}</span>
                    </div>

                    <div className="col-span-7 flex items-center gap-3 min-w-0 pr-2">
                      <span className="text-lg md:text-xl font-extrabold truncate">
                        {t.name}
                      </span>
                      {t.status === "COMPLETED" && (
                        <span className="px-2.5 py-1 rounded-full bg-amber-950 text-yellow-300 text-[10px] font-black uppercase tracking-widest shrink-0">
                          Golden Ticket
                        </span>
                      )}
                      {underAttack && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/80 border border-red-300/60 shrink-0">
                          <motion.span
                            animate={{
                              y: [0, -5, 0, -4, 0],
                              rotate: [-10, 10, -10, 8, 0],
                              scale: [1, 1.15, 0.95, 1.12, 1],
                            }}
                            transition={{
                              repeat: Infinity,
                              duration: 0.75,
                              ease: "easeInOut",
                            }}
                            className="inline-flex text-red-400"
                          >
                            <Skull className="w-5 h-5" />
                          </motion.span>
                          <span className="text-[11px] font-black uppercase tracking-wider text-red-200 font-mono tabular-nums">
                            HACKED {Math.floor(attackSecs / 60)}:
                            {String(attackSecs % 60).padStart(2, "0")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="col-span-3 text-right flex items-center justify-end gap-2">
                      <AnimatePresence>
                        {delta !== undefined && (
                          <motion.span
                            initial={{ opacity: 0, y: 8, scale: 0.8 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8 }}
                            className={`text-xs font-black px-2 py-0.5 rounded-full ${
                              underAttack
                                ? "bg-white text-red-700"
                                : isFirst
                                ? "bg-primary-foreground text-primary"
                                : "bg-primary text-primary-foreground"
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </motion.span>
                        )}
                      </AnimatePresence>
                      <span className="text-2xl font-black tabular-nums inline-flex items-center gap-1">
                        <Zap className="w-5 h-5 shrink-0" />
                        {t.points} pts
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
