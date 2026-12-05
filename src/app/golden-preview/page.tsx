"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Crown, Sparkles } from "lucide-react";

function GoldenPreviewContent() {
  const searchParams = useSearchParams();
  const teamName = searchParams.get("team") || "bingus";
  const points = searchParams.get("points") || "40";
  const clue =
    searchParams.get("clue") || "Congratulations! You found the Golden Ticket!";

  return (
    <div className="fixed inset-0 z-50 min-h-[100dvh] w-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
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
            Team <strong>{teamName}</strong> unlocked the Final Treasure with{" "}
            <strong>{points} Points</strong>!
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-amber-950/15 border border-amber-950/25 text-left space-y-2">
          <div className="text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Winner Pass
          </div>
          <p className="text-base font-extrabold leading-relaxed">{clue}</p>
        </div>
      </div>
    </div>
  );
}

export default function GoldenPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500" />
      }
    >
      <GoldenPreviewContent />
    </Suspense>
  );
}
