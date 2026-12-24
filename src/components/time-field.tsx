"use client";

import { useState } from "react";
import { ChevronRight, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDateLabel, nowTimeStr, todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

export default function TimeField({
  label,
  date,
  time,
  onChange,
  tone = "primary",
}: {
  label: string;
  date: string;
  time: string;
  onChange: (date: string, time: string) => void;
  tone?: "primary" | "lilac";
}) {
  const [editing, setEditing] = useState(false);
  const today = todayKey();
  const isNow = date === today && time === nowTimeStr();
  const dateLabel = isNow ? "现在" : date === today ? "今天" : formatDateLabel(date);

  if (editing) {
    return (
      <div className="rounded-2xl border border-border bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Clock className={cn("h-4 w-4", tone === "lilac" ? "text-lilac-deep" : "text-primary-dark")} />
            {label}
          </span>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-xs font-bold text-primary-dark"
          >
            完成
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => onChange(e.target.value || date, time)}
            aria-label={`${label}日期`}
          />
          <Input
            type="time"
            value={time}
            onChange={(e) => onChange(date, e.target.value || time)}
            aria-label={`${label}时间`}
          />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-3 text-left transition hover:bg-muted/30"
    >
      <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Clock className={cn("h-[17px] w-[17px]", tone === "lilac" ? "text-lilac-deep" : "text-primary-dark")} />
        {label}
      </span>
      <span className="flex items-center gap-1 text-[13px] font-bold text-foreground">
        {dateLabel} · {time}
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
      </span>
    </button>
  );
}
