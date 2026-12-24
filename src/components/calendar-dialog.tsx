"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getMarkedDatesAction } from "@/app/actions/records";
import {
  calendarCells,
  formatDateLabel,
  parseDateKey,
  shiftMonth,
  todayKey,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

const WEEK = ["日", "一", "二", "三", "四", "五", "六"];

export default function CalendarDialog({
  open,
  onOpenChange,
  babyId,
  selectedDate,
  today,
  markedDates,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  babyId: string;
  selectedDate: string;
  today: string;
  markedDates: string[];
  onSelect: (dateKey: string) => void;
}) {
  const init = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(init.year);
  const [viewMonth, setViewMonth] = useState(init.month);
  const [marks, setMarks] = useState<Set<string>>(() => new Set(markedDates));
  const [loading, setLoading] = useState(false);

  const cells = calendarCells(viewYear, viewMonth);
  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, "0")}`;

  async function changeMonth(delta: number) {
    const next = shiftMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.month);
    setLoading(true);
    try {
      const res = await getMarkedDatesAction(babyId, next.year, next.month);
      if (res.ok) setMarks(new Set(res.dates));
    } finally {
      setLoading(false);
    }
  }

  function pick(dateKey: string) {
    onSelect(dateKey);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {viewYear}年{viewMonth}月
          </DialogTitle>
          <div className="flex items-center gap-1.5 pr-8">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="flex h-7 w-7 items-center justify-center rounded-[10px] border border-border bg-card text-[#7d6859] transition hover:bg-muted/40"
              aria-label="上个月"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="flex h-7 w-7 items-center justify-center rounded-[10px] border border-border bg-card text-[#7d6859] transition hover:bg-muted/40"
              aria-label="下个月"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </DialogHeader>
        <DialogDescription className="sr-only">选择要查看的日期</DialogDescription>

        <div className="grid grid-cols-7 pb-1">
          {WEEK.map((w) => (
            <span key={w} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5">
          {cells.map((key) => {
            const isCurrent = key.startsWith(monthPrefix);
            const isSelected = key === selectedDate;
            const isToday = key === today;
            const hasMark = marks.has(key);
            const day = Number(key.slice(8, 10));
            return (
              <button
                key={key}
                type="button"
                onClick={() => pick(key)}
                className={cn(
                  "relative flex h-10 flex-col items-center justify-center gap-0.5 rounded-[13px] text-[13px] font-semibold transition",
                  !isCurrent && "text-[#cdbfb2]",
                  isCurrent && !isSelected && "text-[#5f4d42] hover:bg-muted/60",
                  isToday && !isSelected && "text-primary-dark shadow-[inset_0_0_0_1.5px_#e98a6b]",
                  isSelected &&
                    "bg-gradient-to-br from-[#f09b7d] to-[#e98a6b] font-extrabold text-white shadow-[0_6px_14px_rgba(233,138,107,0.3)]"
                )}
              >
                {day}
                {hasMark && (
                  <span
                    className={cn(
                      "h-1 w-1 rounded-full",
                      isSelected ? "bg-white" : "bg-primary"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-3 px-1 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <i className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            有记录的日期
          </span>
          <span>{loading ? "加载中…" : "左右箭头切换月份"}</span>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-border bg-card px-3 py-2.5">
          <div>
            <div className="text-xs font-bold">
              已选择：{formatDateLabel(selectedDate)}
              {selectedDate === today ? " · 今天" : ""}
            </div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">点击日期即可切换查看</div>
          </div>
          <button
            type="button"
            onClick={() => pick(todayKey())}
            className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-[0_6px_12px_rgba(233,138,107,0.25)] transition active:scale-95"
          >
            {selectedDate === today ? "查看今日" : "回到今天"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
