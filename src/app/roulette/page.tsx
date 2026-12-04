"use client";

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { Sparkles, Users, RotateCcw, ArrowRight, Trophy } from "lucide-react";

interface WaitingUser {
  id: string;
  name: string;
}

const SLICE_COLORS = [
  { bg: "#082942", text: "#f8fafc" },
  { bg: "#bff70d", text: "#021826" },
  { bg: "#0d3b5c", text: "#f8fafc" },
  { bg: "#9ed600", text: "#021826" },
];

export default function TeamRoulettePage() {
  const [serverUsers, setServerUsers] = useState<WaitingUser[]>([]);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [currentTeamPicked, setCurrentTeamPicked] = useState<WaitingUser[]>([]);
  const [teamSize, setTeamSize] = useState(5);
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastPicked, setLastPicked] = useState<WaitingUser | null>(null);
  const [teamCounter, setTeamCounter] = useState(1);
  const [pickingSequence, setPickingSequence] = useState(false);

  const runIdRef = useRef(0);
  const rotationRef = useRef(0);

  const loadWaiting = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setServerUsers(data.waitingUsers || []);
    } catch {
      // silent retry
    }
  }, []);

  useEffect(() => {
    loadWaiting();
    const id = setInterval(loadWaiting, 3000);
    return () => clearInterval(id);
  }, [loadWaiting]);

  const wheelPool = useMemo(() => {
    const pickedSet = new Set(pickedIds);
    return serverUsers.filter((u) => !pickedSet.has(u.id));
  }, [serverUsers, pickedIds]);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function handlePickTeam() {
    if (pickingSequence || spinning) return;

    let activeTeam = currentTeamPicked;
    if (activeTeam.length >= teamSize) {
      if (wheelPool.length === 0) return;
      setCurrentTeamPicked([]);
      setLastPicked(null);
      setTeamCounter((c) => c + 1);
      activeTeam = [];
    }

    const needed = Math.min(teamSize - activeTeam.length, wheelPool.length);
    if (needed <= 0) return;

    const myRunId = ++runIdRef.current;
    setPickingSequence(true);

    let localPool = [...wheelPool];

    for (let step = 0; step < needed; step++) {
      if (runIdRef.current !== myRunId || localPool.length === 0) break;

      setLastPicked(null);
      const count = localPool.length;
      const winnerIndex = Math.floor(Math.random() * count);
      const winner = localPool[winnerIndex];

      if (count > 1) {
        const sliceAngle = 360 / count;
        const targetMod = (360 - (winnerIndex + 0.5) * sliceAngle + 360) % 360;
        const currentMod = ((rotationRef.current % 360) + 360) % 360;
        const delta = (targetMod - currentMod + 360) % 360;
        const nextDeg = rotationRef.current + 360 * 4 + delta;

        rotationRef.current = nextDeg;
        setSpinning(true);
        setRotationDeg(nextDeg);

        await sleep(1900);
        if (runIdRef.current !== myRunId) break;
        setSpinning(false);
      } else {
        await sleep(500);
        if (runIdRef.current !== myRunId) break;
      }

      setLastPicked(winner);
      setPickedIds((prev) => [...prev, winner.id]);
      setCurrentTeamPicked((prev) => [...prev, winner]);
      localPool = localPool.filter((u) => u.id !== winner.id);

      if (step < needed - 1) {
        await sleep(600);
      }
    }

    if (runIdRef.current === myRunId) {
      setSpinning(false);
      setPickingSequence(false);
    }
  }

  function handleNextTeam() {
    runIdRef.current++;
    setSpinning(false);
    setPickingSequence(false);
    setCurrentTeamPicked([]);
    setLastPicked(null);
    setTeamCounter((c) => c + 1);
  }

  function handleResetWheel() {
    runIdRef.current++;
    setSpinning(false);
    setPickingSequence(false);
    rotationRef.current = 0;
    setRotationDeg(0);
    setPickedIds([]);
    setCurrentTeamPicked([]);
    setLastPicked(null);
    setTeamCounter(1);
    loadWaiting();
  }

  const n = wheelPool.length;
  const sliceAngle = n > 0 ? 360 / n : 360;

  return (
    <div className="min-h-screen bg-background text-foreground p-5 md:p-8 flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Live Team Randomizer
          </p>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight mt-0.5">
            RI Discovery Day — Team Roulette
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-bold">
            <span>Team Size:</span>
            {[4, 5].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setTeamSize(sz)}
                className={`px-2.5 py-1 rounded-lg font-extrabold ${
                  teamSize === sz
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetWheel}
            className="px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-bold flex items-center gap-1.5 hover:bg-muted"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Wheel
          </button>
          <Link
            href="/leaderboard"
            className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" /> Leaderboard
          </Link>
        </div>
      </header>

      {/* Main Split: Wheel on Left, Picked Team Cards on Right */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Spinning Roulette Wheel */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col items-center justify-center gap-5">
          <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center">
            {/* Top Pointer */}
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0"
              style={{
                borderLeft: "16px solid transparent",
                borderRight: "16px solid transparent",
                borderTop: "28px solid #bff70d",
                filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))",
              }}
            />

            {n === 0 ? (
              <div className="w-full h-full rounded-full border-4 border-dashed border-border bg-card flex flex-col items-center justify-center p-8 text-center">
                <Users className="w-12 h-12 text-muted-foreground mb-3" />
                <p className="text-lg font-black">No Waiting Players Left</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Verified participants without a team automatically appear here.
                </p>
              </div>
            ) : n === 1 ? (
              <div className="w-full h-full rounded-full border-8 border-primary bg-card flex flex-col items-center justify-center p-8 text-center shadow-2xl">
                <span className="text-xs font-extrabold uppercase tracking-widest text-primary">
                  Last Player Remaining
                </span>
                <p className="text-3xl font-black mt-2">{wheelPool[0].name}</p>
              </div>
            ) : (
              <svg
                viewBox="0 0 500 500"
                className="w-full h-full drop-shadow-2xl"
                style={{
                  transform: `rotate(${rotationDeg}deg)`,
                  transition: spinning
                    ? "transform 1.8s cubic-bezier(0.15, 0.85, 0.2, 1)"
                    : "none",
                }}
              >
                <circle
                  cx="250"
                  cy="250"
                  r="246"
                  fill="#021826"
                  stroke="#bff70d"
                  strokeWidth="6"
                />
                {wheelPool.map((u, idx) => {
                  const startDeg = idx * sliceAngle - 90;
                  const endDeg = (idx + 1) * sliceAngle - 90;
                  const startRad = (startDeg * Math.PI) / 180;
                  const endRad = (endDeg * Math.PI) / 180;
                  const r = 240;
                  const x1 = 250 + r * Math.cos(startRad);
                  const y1 = 250 + r * Math.sin(startRad);
                  const x2 = 250 + r * Math.cos(endRad);
                  const y2 = 250 + r * Math.sin(endRad);
                  const largeArc = sliceAngle > 180 ? 1 : 0;
                  const pathD = `M 250 250 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                  const palette = SLICE_COLORS[idx % SLICE_COLORS.length];
                  const midDeg = idx * sliceAngle + sliceAngle / 2 - 90;
                  const label =
                    u.name.length > 16 ? `${u.name.slice(0, 15)}…` : u.name;
                  return (
                    <g key={u.id}>
                      <path
                        d={pathD}
                        fill={palette.bg}
                        stroke="#021826"
                        strokeWidth="2"
                      />
                      <text
                        x="250"
                        y="250"
                        fill={palette.text}
                        fontSize={n > 20 ? "10" : n > 12 ? "12" : "14"}
                        fontWeight="800"
                        textAnchor="end"
                        dominantBaseline="middle"
                        transform={`rotate(${midDeg} 250 250) translate(224, 0)`}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="250"
                  cy="250"
                  r="28"
                  fill="#021826"
                  stroke="#bff70d"
                  strokeWidth="4"
                />
              </svg>
            )}
          </div>

          {/* Controls below wheel */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={pickingSequence || spinning || wheelPool.length === 0}
              onClick={handlePickTeam}
              className="px-8 py-4 rounded-2xl bg-primary text-primary-foreground text-base font-black uppercase tracking-wider shadow-lg hover:opacity-95 active:scale-95 transition disabled:opacity-40"
            >
              {pickingSequence
                ? `Picking Team ${teamCounter} (${currentTeamPicked.length}/${teamSize})...`
                : currentTeamPicked.length >= teamSize
                ? `Pick Team ${teamCounter + 1}`
                : `Pick Team ${teamCounter}`}
            </button>
          </div>

          {lastPicked && (
            <div className="px-5 py-3 rounded-2xl bg-card border-2 border-primary text-center animate-bounce">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary block">
                Picked!
              </span>
              <span className="text-xl font-black">{lastPicked.name}</span>
            </div>
          )}
        </div>

        {/* Right: Picked Team Members Sidebar */}
        <aside className="lg:col-span-5 xl:col-span-4 p-6 rounded-3xl bg-card border-2 border-border space-y-5 self-stretch flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary">
                  Forming Now
                </span>
                <h2 className="text-xl font-black">
                  Team {teamCounter} ({currentTeamPicked.length} / {teamSize})
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-background border border-border text-xs font-bold">
                {wheelPool.length} left
              </span>
            </div>

            {currentTeamPicked.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-border text-center text-xs text-muted-foreground">
                Click <strong>Pick Team {teamCounter}</strong> to spin the roulette and auto-pick {teamSize} members!
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentTeamPicked.map((member, i) => (
                  <div
                    key={member.id}
                    className="p-3.5 rounded-2xl bg-background border border-primary/50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-primary text-primary-foreground font-black text-xs flex items-center justify-center shrink-0">
                        #{i + 1}
                      </span>
                      <span className="text-base font-extrabold truncate">
                        {member.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {currentTeamPicked.length >= teamSize && (
              <div className="p-4 rounded-2xl bg-primary/15 border border-primary text-xs font-bold space-y-1">
                <p className="text-sm font-black text-primary">
                  Team {teamCounter} Ready!
                </p>
                <p>
                  All {teamSize} players stand up and head to a Staff member to scan your QR codes!
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={currentTeamPicked.length === 0 || spinning || pickingSequence}
            onClick={handleNextTeam}
            className="w-full py-3.5 rounded-2xl border-2 border-primary bg-background hover:bg-primary hover:text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-2 transition disabled:opacity-40"
          >
            Next Team <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
