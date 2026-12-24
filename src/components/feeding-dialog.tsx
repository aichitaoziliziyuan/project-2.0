"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Droplet, Milk, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { deleteFeedingAction, saveFeedingAction } from "@/app/actions/records";
import {
  FEEDING_AMOUNT_PRESETS,
  FEEDING_LABELS,
  FEEDING_TYPES,
  type FeedingType,
} from "@/lib/constants";
import { getTimeStr, nowTimeStr, toDateKey } from "@/lib/dates";
import type { FeedingItem } from "@/lib/queries";
import { cn } from "@/lib/utils";
import TimeField from "./time-field";

export default function FeedingDialog({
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
  record?: FeedingItem;
  defaults: { type: FeedingType; amountMl: number };
}) {
  const router = useRouter();
  const [date, setDate] = useState(record ? toDateKey(new Date(record.fedAt)) : selectedDate);
  const [time, setTime] = useState(record ? getTimeStr(new Date(record.fedAt)) : nowTimeStr());
  const [type, setType] = useState<FeedingType>(record?.type ?? defaults.type ?? "BREAST");
  const [amount, setAmount] = useState(String(record?.amountMl ?? defaults.amountMl ?? 90));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const amountNum = Number(amount);
  const amountValid = amount.trim() !== "" && Number.isFinite(amountNum) && Number.isInteger(amountNum) && amountNum > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amountValid) {
      setError("请输入奶量（ml，正整数）");
      return;
    }
    setPending(true);
    setError("");
    try {
      const res = await saveFeedingAction({
        id: record?.id,
        babyId,
        date,
        time,
        type,
        amountMl: amountNum,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(record ? "已更新喂养记录" : "已记录喂养");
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
      const res = await deleteFeedingAction(record.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("已删除喂养记录");
      setConfirmDelete(false);
      onOpenChange(false);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{record ? "编辑喂养" : "添加喂养"}</DialogTitle>
          </DialogHeader>
          <DialogDescription className="sr-only">填写喂养时间、类型与奶量</DialogDescription>

          <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
            <TimeField label="时间" date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} />

            <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
              <span>吃什么</span>
              <span className="text-[10px] font-medium text-muted-foreground">默认记住上次选择</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {FEEDING_TYPES.map((t) => {
                const selected = type === t;
                const Icon = t === "WATER" ? Droplet : Milk;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-1.5 rounded-[18px] border-[1.5px] px-2 py-3 text-[13px] font-bold transition",
                      selected
                        ? "border-primary bg-[#fce3d6] text-primary-dark shadow-[0_6px_14px_rgba(233,138,107,0.16)]"
                        : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
                    )}
                  >
                    {selected && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />}
                    <Icon className={cn("h-[22px] w-[22px]", selected ? "text-primary-dark" : "text-[#a08a7b]")} />
                    <span>{FEEDING_LABELS[t]}</span>
                  </button>
                );
              })}
            </div>

            <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
              <span>量（单位 ml）</span>
              <span className="text-[10px] font-medium text-muted-foreground">必填 · 记住上次用量</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FEEDING_AMOUNT_PRESETS.map((v) => {
                const selected = amount === String(v);
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmount(String(v))}
                    className={cn(
                      "rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold tabular-nums transition",
                      selected
                        ? "border-primary bg-[#fce3d6] font-bold text-primary-dark"
                        : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
                    )}
                  >
                    {v} ml
                  </button>
                );
              })}
            </div>
            <div className="relative mt-2">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="输入奶量"
                className="pr-10 tabular-nums"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                ml
              </span>
            </div>

            {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="mt-4 h-12 w-full" disabled={pending || !amountValid}>
              {pending ? "保存中…" : record ? "保存修改" : `保存 · ${FEEDING_LABELS[type]}`}
            </Button>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              {record ? "修改后立即生效" : "默认时间=现在、类型与量记住上次选择"}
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
          <AlertDialogTitle>删除这条喂养记录？</AlertDialogTitle>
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
