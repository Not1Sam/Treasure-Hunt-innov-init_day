"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function NotFoundPage() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(2);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.replace("/");
          return 0;
        }
        return prev - 1;
      });
    }, 600);

    const redirectTimeout = setTimeout(() => {
      router.replace("/");
    }, 1300);

    return () => {
      clearInterval(timer);
      clearTimeout(redirectTimeout);
    };
  }, [router]);

  return (
    <div className="h-[100dvh] w-screen flex flex-col items-center justify-center p-6 bg-background text-foreground text-center select-none">
      <div className="max-w-sm w-full p-6 rounded-3xl bg-card border-2 border-primary space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground mx-auto flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full bg-muted text-foreground inline-block">
          404 • Restricted or Unknown Route
        </span>
        <h1 className="text-xl font-black">Navigation Out of Bounds</h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          This route does not exist or is locked. Automatically returning you to
          your active navigation screen in{" "}
          <strong className="text-foreground">{countdown}s</strong>...
        </p>
        <button
          type="button"
          onClick={() => router.replace("/")}
          className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-2 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to App Immediately
        </button>
      </div>
    </div>
  );
}
