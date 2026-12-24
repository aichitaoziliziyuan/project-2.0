"use client";

import { useEffect, useState } from "react";
import { Moon } from "lucide-react";
import { SLEEP_DIRECTION_FULL, type SleepDirection } from "@/lib/constants";
import { formatElapsed } from "@/lib/dates";
import { cn } from "@/lib/utils";

export default function OngoingCard({
  startAt,
  direction,
  onWake,
  className,
}: {
  startAt: string;
  direction: SleepDirection;
  onWake: () => Promise<void>;
  className?: string;
}) {
  const [elapsed, setElapsed] = useState(() => Date.now() - new Date(startAt).getTime());
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const tick = () => setElapsed(Date.now() - new Date(startAt).getTime());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [startAt]);

  async function handleWake() {
    if (pending) return;
    setPending(true);
    try {
      await onWake();
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-[19px] border border-lilac-line bg-gradient-to-br from-[#f4effb] to-[#ebe2f7] px-3 py-2.5",
        className
      )}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lilac-deep">
        <Moon className="h-[18px] w-[18px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[13px] font-bold text-lilac-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-lilac-deep shadow-[0_0_0_3px_rgba(143,122,184,0.18)]" />
          正在睡觉
        </div>
        <div className="mt-0.5 text-[11px] tabular-nums text-[#8a7aa8]">
          已睡 {formatElapsed(elapsed)} · 方向：{SLEEP_DIRECTION_FULL[direction]}
        </div>
      </div>
      <button
        type="button"
        onClick={handleWake}
        disabled={pending}
        className="shrink-0 rounded-full bg-lilac-deep px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_5px_12px_rgba(143,122,184,0.3)] transition active:scale-95 disabled:opacity-60"
      >
        {pending ? "结束中…" : "醒了"}
      </button>
    </div>
  );
}
