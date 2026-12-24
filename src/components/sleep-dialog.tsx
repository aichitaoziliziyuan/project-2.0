"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Moon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteSleepAction, saveSleepAction } from "@/app/actions/records";
import {
  SLEEP_DIRECTIONS,
  SLEEP_DIRECTION_FULL,
  SLEEP_DIRECTION_LABELS,
  type SleepDirection,
} from "@/lib/constants";
import {
  addDaysKey,
  combineDateTime,
  getTimeStr,
  nowTimeStr,
  toDateKey,
  todayKey,
} from "@/lib/dates";
import type { SleepItem } from "@/lib/queries";
import { cn } from "@/lib/utils";
import TimeField from "./time-field";

export default function SleepDialog({
  open,
  onOpenChange,
  babyId,
  selectedDate,
  record,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  babyId: string;
  selectedDate: string;
  record?: SleepItem;
  defaults: { direction: SleepDirection };
}) {
  const router = useRouter();
  const today = todayKey();

  const initialStart = record ? new Date(record.startAt) : combineDateTime(selectedDate, nowTimeStr());
  const initialEnd = record?.endAt
    ? new Date(record.endAt)
    : selectedDate !== today
      ? new Date(initialStart.getTime() + 3600_000)
      : null;

  const [startDate, setStartDate] = useState(toDateKey(initialStart));
  const [startTime, setStartTime] = useState(getTimeStr(initialStart));
  const [endEnabled, setEndEnabled] = useState(Boolean(initialEnd));
  const [endDate, setEndDate] = useState(initialEnd ? toDateKey(initialEnd) : toDateKey(initialStart));
  const [endTime, setEndTime] = useState(
    initialEnd ? getTimeStr(initialEnd) : getTimeStr(new Date(initialStart.getTime() + 3600_000))
  );
  const [direction, setDirection] = useState<SleepDirection>(record?.direction ?? defaults.direction ?? "BACK");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleStart(d: string, t: string) {
    setStartDate(d);
    setStartTime(t);
    if (endEnabled && endDate === startDate && endTime <= t) {
      setEndDate(addDaysKey(d, 1));
    }
  }

  function handleEnd(d: string, t: string) {
    let nextDate = d;
    if (d < startDate) nextDate = startDate;
    if (nextDate === startDate && t <= startTime) nextDate = addDaysKey(startDate, 1);
    setEndDate(nextDate);
    setEndTime(t);
  }

  function enableEnd() {
    const start = combineDateTime(startDate, startTime);
    const end = new Date(start.getTime() + 3600_000);
    setEndDate(toDateKey(end));
    setEndTime(getTimeStr(end));
    setEndEnabled(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const start = combineDateTime(startDate, startTime);
    if (endEnabled) {
      const end = combineDateTime(endDate, endTime);
      if (end.getTime() <= start.getTime()) {
        setError("醒来时间需晚于入睡时间");
        return;
      }
    }
    setPending(true);
    setError("");
    try {
      const res = await saveSleepAction({
        id: record?.id,
        babyId,
        startDate,
        startTime,
        endDate: endEnabled ? endDate : null,
        endTime: endEnabled ? endTime : null,
        direction,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(record ? "已更新睡眠记录" : endEnabled ? "已保存睡眠" : "已开始睡觉计时");
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("保存失败，请稍后重试");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!record) return;
    setPending(true);
    try {
      const res = await deleteSleepAction(record.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("已删除睡眠记录");
      setConfirmDelete(false);
      onOpenChange(false);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  const saveLabel = record ? "保存修改" : endEnabled ? "保存睡眠" : "开始睡觉";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{record ? "编辑睡眠" : "添加睡眠"}</DialogTitle>
          </DialogHeader>
          <DialogDescription className="sr-only">填写入睡时间、醒来时间与睡眠方向</DialogDescription>

          <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
            <TimeField
              label="入睡时间"
              date={startDate}
              time={startTime}
              onChange={handleStart}
              tone="lilac"
            />

            {endEnabled ? (
              <div className="mt-2">
                <TimeField
                  label="醒来时间"
                  date={endDate}
                  time={endTime}
                  onChange={handleEnd}
                  tone="lilac"
                />
                <button
                  type="button"
                  onClick={() => setEndEnabled(false)}
                  className="mt-1.5 px-1 text-[11px] font-semibold text-lilac-deep"
                >
                  改为「还没醒」，开始计时
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={enableEnd}
                className="mt-2 flex w-full items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-3 text-left transition hover:bg-muted/30"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Moon className="h-[17px] w-[17px] text-lilac-deep" />
                  醒来时间
                </span>
                <span className="flex items-center gap-1 text-[13px] font-bold text-lilac-deep">
                  还没醒
                  <span className="ml-1 text-[10px] font-medium text-[#9b8bb8]">点此补录</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </span>
              </button>
            )}

            <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
              <span>方向</span>
              <span className="text-[10px] font-medium text-muted-foreground">睡姿朝向 · 默认「平」</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SLEEP_DIRECTIONS.map((d) => {
                const selected = direction === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDirection(d)}
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-1 rounded-[18px] border-[1.5px] px-2 py-3 text-[13px] font-bold transition",
                      selected
                        ? "border-lilac-deep bg-lilac-soft text-lilac-ink shadow-[0_6px_14px_rgba(143,122,184,0.16)]"
                        : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
                    )}
                  >
                    {selected && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-lilac-deep" />}
                    <Moon className={cn("h-[22px] w-[22px]", selected ? "text-lilac-deep" : "text-[#a08a7b]")} />
                    <span>{SLEEP_DIRECTION_LABELS[d]}</span>
                    <span className={cn("text-[9px] font-medium", selected ? "text-[#8a7aa8]" : "text-muted-foreground")}>
                      {d === "BACK" ? "仰卧" : SLEEP_DIRECTION_FULL[d]}
                    </span>
                  </button>
                );
              })}
            </div>

            {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}

            <Button
              type="submit"
              size="lg"
              variant={endEnabled ? "default" : "lilac"}
              className="mt-4 h-12 w-full"
              disabled={pending}
            >
              {pending ? "保存中…" : saveLabel}
            </Button>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-muted-foreground">
              保存后主页置顶计时，醒来点「醒了」结束；改醒来时间可补录
            </p>

            {record && (
              <Button
                type="button"
                variant="ghost"
                className="mt-1 h-10 w-full text-destructive hover:bg-destructive/10"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                删除这条记录
              </Button>
            )}
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogTitle>删除这条睡眠记录？</AlertDialogTitle>
          <AlertDialogDescription>删除后不可恢复。</AlertDialogDescription>
          <div className="mt-4 flex gap-2">
            <AlertDialogCancel disabled={pending}>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={pending}>
              {pending ? "删除中…" : "确认删除"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
