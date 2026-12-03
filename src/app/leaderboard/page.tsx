"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Trophy, ShieldAlert, Radio, RefreshCw } from "lucide-react";

export default function LiveProjectorLeaderboard() {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [load]);

  const teams = data?.teams || [];
  const attacks = data?.activeAttacks || [];
  const config = data?.config || {};

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-10 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
            {config.organizationName || "EMSI Innovation Club"} • Live Scoreboard
          </p>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight flex items-center gap-3 mt-1">
            <Trophy className="w-8 h-8" />
            {config.eventTitle || "The Lost Treasure"}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-full border border-border bg-card text-xs font-extrabold uppercase tracking-wider">
            Final Clue:{" "}
            {config.finalTreasureReleased ? "RELEASED" : "LOCKED"}
          </span>
          <button
            onClick={load}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {config.broadcastMessage && (
        <div className="p-4 rounded-2xl bg-primary text-primary-foreground flex items-center gap-3 animate-pulse">
          <Radio className="w-5 h-5 shrink-0" />
          <p className="text-base md:text-lg font-black">
            {config.broadcastMessage}
          </p>
        </div>
      )}

      {attacks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {attacks.map((a: any) => {
            const secs = Math.max(
              0,
              Math.floor((new Date(a.expiresAt).getTime() - Date.now()) / 1000)
            );
            const mins = Math.floor(secs / 60);
            const rem = secs % 60;
            return (
              <div
                key={a.id}
                className="p-4 rounded-2xl border-2 border-primary bg-card flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                      Active Ransomware Attack ({a.cypherType})
                    </p>
                    <p className="text-sm font-black">
                      {a.attackerTeam?.name} &rarr; {a.targetTeam?.name}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-lg font-black">
                  {mins}:{String(rem).padStart(2, "0")}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-3xl border border-border bg-card overflow-hidden">
        <table className="w-full text-left">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="p-4 w-20">Rank</th>
              <th className="p-4">Team</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {teams.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="p-8 text-center text-sm text-muted-foreground"
                >
                  Waiting for teams to start the hunt...
                </td>
              </tr>
            )}
            {teams.map((t: any, idx: number) => (
              <tr
                key={t.id}
                className={idx === 0 ? "bg-muted/40 font-black" : ""}
              >
                <td className="p-4 text-xl font-black">#{idx + 1}</td>
                <td className="p-4 text-lg font-extrabold">{t.name}</td>
                <td className="p-4">
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full border border-border bg-background">
                    {t.status}
                  </span>
                </td>
                <td className="p-4 text-right text-2xl font-black">
                  {t.points} pts
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
