"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Circle, Minus, Plus, Ruler, Scale } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { saveBodyAction } from "@/app/actions/body";
import { formatDateLabel } from "@/lib/dates";
import type { BodyItem } from "@/lib/queries";
import { cn } from "@/lib/utils";

function toStr(n: number | null | undefined) {
  return n == null ? "" : String(Number(n.toFixed(2)));
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export default function BodyDialog({
  open,
  onOpenChange,
  babyId,
  bodyRecords,
  today,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  babyId: string;
  bodyRecords: BodyItem[];
  today: string;
}) {
  const router = useRouter();
  const latest = bodyRecords[0] ?? null;
  const todayRecord = bodyRecords.find((r) => r.measuredDate === today) ?? null;
  const initial = todayRecord ?? latest;

  const [measuredDate, setMeasuredDate] = useState(today);
  const [weight, setWeight] = useState(toStr(initial?.weightKg));
  const [height, setHeight] = useState(toStr(initial?.heightCm));
  const [head, setHead] = useState(toStr(initial?.headCm));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function handleDateChange(nextDate: string) {
    if (!nextDate) return;
    setMeasuredDate(nextDate);
    const found = bodyRecords.find((r) => r.measuredDate === nextDate) ?? latest;
    setWeight(toStr(found?.weightKg));
    setHeight(toStr(found?.heightCm));
    setHead(toStr(found?.headCm));
    setError("");
  }

  function stepValue(value: string, step: number, setter: (v: string) => void) {
    const current = Number(value);
    const base = Number.isFinite(current) ? current : 0;
    const next = Math.max(0, round1(base + step));
    setter(next === 0 ? "" : String(next));
  }

  function parseOptional(value: string): number | null | "invalid" {
    if (value.trim() === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return "invalid";
    return n;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const weightKg = parseOptional(weight);
    const heightCm = parseOptional(height);
    const headCm = parseOptional(head);
    if (weightKg === "invalid" || heightCm === "invalid" || headCm === "invalid") {
      setError("请输入大于 0 的数字，或留空");
      return;
    }
    if (weightKg == null && heightCm == null && headCm == null) {
      setError("请至少填写一项身体数据");
      return;
    }
    setPending(true);
    setError("");
    try {
      const res = await saveBodyAction({
        babyId,
        measuredDate,
        weightKg,
        heightCm,
        headCm,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(`已保存 ${formatDateLabel(measuredDate)} 的身体数据`);
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("保存失败，请稍后重试");
    } finally {
      setPending(false);
    }
  }

  const rows = [
    {
      key: "weight",
      label: "体重",
      unit: "kg",
      step: 0.1,
      value: weight,
      setter: setWeight,
      icon: Scale,
      iconCls: "bg-[#fdece5] text-primary-dark",
    },
    {
      key: "height",
      label: "身高",
      unit: "cm",
      step: 0.5,
      value: height,
      setter: setHeight,
      icon: Ruler,
      iconCls: "bg-[#fff4d9] text-[#b4812c]",
    },
    {
      key: "head",
      label: "头围",
      unit: "cm",
      step: 0.5,
      value: head,
      setter: setHead,
      icon: Circle,
      iconCls: "bg-lilac-soft text-[#7b67a3]",
    },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>身体数据</DialogTitle>
        </DialogHeader>
        <DialogDescription className="-mt-2 mb-3">
          每天仅保留一条，显示在主页底部；同一天重复保存会覆盖当天数据。
        </DialogDescription>

        <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
          <div className="flex flex-col gap-2">
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className="flex items-center gap-2.5 rounded-[17px] border border-border bg-card px-3 py-2.5"
                >
                  <div className={cn("flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px]", row.iconCls)}>
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div className="flex-1 text-[13px] font-bold">{row.label}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepValue(row.value, -row.step, row.setter)}
                      className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-[#f6eee3] text-[#7d6859] transition active:scale-95"
                      aria-label={`${row.label}减`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <div className="relative">
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0}
                        value={row.value}
                        onChange={(e) => row.setter(e.target.value)}
                        placeholder="--"
                        className="h-9 w-[86px] border-0 bg-transparent px-0 pr-7 text-center text-[17px] font-extrabold tabular-nums shadow-none focus-visible:ring-0"
                      />
                      <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                        {row.unit}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => stepValue(row.value, row.step, row.setter)}
                      className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-[#f6eee3] text-[#7d6859] transition active:scale-95"
                      aria-label={`${row.label}加`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
            <span>测量日期</span>
            <span className="text-[10px] font-medium text-muted-foreground">默认今天</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-2">
            <span className="text-xs font-semibold text-muted-foreground">日期</span>
            <Input
              type="date"
              value={measuredDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="h-9 w-auto border-0 bg-transparent px-1 text-right text-[13px] font-bold shadow-none focus-visible:ring-0"
            />
          </div>

          {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}

          <Button type="submit" size="lg" className="mt-4 h-12 w-full" disabled={pending}>
            {pending ? "保存中…" : "保存"}
          </Button>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">
            每天只保留一条，重复保存会覆盖当天数据
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
