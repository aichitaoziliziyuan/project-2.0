"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Droplet, Trash2 } from "lucide-react";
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
import { deleteDiaperAction, saveDiaperAction } from "@/app/actions/records";
import {
  DIAPER_AMOUNTS,
  DIAPER_AMOUNT_LABELS,
  DIAPER_COLOR_HEX,
  DIAPER_COLOR_LABELS,
  DIAPER_COLORS,
  DIAPER_KINDS,
  DIAPER_KIND_LABELS,
  type DiaperAmount,
  type DiaperColor,
  type DiaperKind,
} from "@/lib/constants";
import { getTimeStr, nowTimeStr, toDateKey } from "@/lib/dates";
import type { DiaperItem } from "@/lib/queries";
import { cn } from "@/lib/utils";
import TimeField from "./time-field";

const KIND_SUB: Record<DiaperKind, string> = {
  PEE: "嘘嘘",
  POO: "臭臭",
  MIXED: "嘘嘘 + 臭臭",
};

export default function DiaperDialog({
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
  record?: DiaperItem;
  defaults: { kind: DiaperKind; color: DiaperColor; amount: DiaperAmount };
}) {
  const router = useRouter();
  const [date, setDate] = useState(record ? toDateKey(new Date(record.happenedAt)) : selectedDate);
  const [time, setTime] = useState(record ? getTimeStr(new Date(record.happenedAt)) : nowTimeStr());
  const [kind, setKind] = useState<DiaperKind>(record?.kind ?? defaults.kind ?? "PEE");
  const [color, setColor] = useState<DiaperColor>(record?.color ?? defaults.color ?? "YELLOW");
  const [amount, setAmount] = useState<DiaperAmount>(record?.amount ?? defaults.amount ?? "MEDIUM");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res = await saveDiaperAction({
        id: record?.id,
        babyId,
        date,
        time,
        kind,
        color: kind === "PEE" ? null : color,
        amount,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(record ? "已更新尿布记录" : "已记录尿布");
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
      const res = await deleteDiaperAction(record.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("已删除尿布记录");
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
            <DialogTitle>{record ? "编辑尿布" : "添加尿布"}</DialogTitle>
          </DialogHeader>
          <DialogDescription className="sr-only">填写时间、大小便、颜色与量</DialogDescription>

          <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
            <TimeField label="时间" date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} />

            <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
              <span>大小便</span>
              <span className="text-[10px] font-medium text-muted-foreground">三选一</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIAPER_KINDS.map((k) => {
                const selected = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-1 rounded-[18px] border-[1.5px] px-2 py-3 text-[13px] font-bold transition",
                      selected
                        ? "border-primary bg-[#fce3d6] text-primary-dark shadow-[0_6px_14px_rgba(233,138,107,0.16)]"
                        : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
                    )}
                  >
                    {selected && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />}
                    <Droplet className={cn("h-[22px] w-[22px]", selected ? "text-primary-dark" : "text-[#a08a7b]")} />
                    <span>{DIAPER_KIND_LABELS[k]}</span>
                    <span className={cn("text-[9px] font-medium", selected ? "text-[#b97b64]" : "text-muted-foreground")}>
                      {KIND_SUB[k]}
                    </span>
                  </button>
                );
              })}
            </div>

            {kind !== "PEE" && (
              <>
                <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
                  <span>颜色</span>
                  <span className="text-[10px] font-medium text-muted-foreground">仅大便 / 都有时填写</span>
                </div>
                <div className="flex items-start justify-between px-1">
                  {DIAPER_COLORS.map((c) => {
                    const selected = color === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <span
                          className={cn(
                            "h-8 w-8 rounded-full border-2 border-white shadow-[0_0_0_1px_#f0e4d6,0_2px_5px_rgba(75,58,49,0.08)] transition",
                            selected && "shadow-[0_0_0_2px_#e98a6b,0_3px_8px_rgba(233,138,107,0.22)]"
                          )}
                          style={{ backgroundColor: DIAPER_COLOR_HEX[c] }}
                        />
                        <span className={cn("text-[10px] font-semibold", selected ? "text-primary-dark" : "text-muted-foreground")}>
                          {DIAPER_COLOR_LABELS[c]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
              <span>量</span>
              <span className="text-[10px] font-medium text-muted-foreground">默认「中」</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DIAPER_AMOUNTS.map((a) => {
                const selected = amount === a;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAmount(a)}
                    className={cn(
                      "rounded-xl border px-3.5 py-1.5 text-[12px] font-semibold transition",
                      selected
                        ? "border-primary bg-[#fce3d6] font-bold text-primary-dark"
                        : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
                    )}
                  >
                    {DIAPER_AMOUNT_LABELS[a]}
                  </button>
                );
              })}
            </div>

            {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="mt-4 h-12 w-full" disabled={pending}>
              {pending ? "保存中…" : record ? "保存修改" : `保存 · ${DIAPER_KIND_LABELS[kind]}`}
            </Button>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              {record ? "修改后立即生效" : "默认值已选好：量中、颜色黄；直接点保存即可"}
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
          <AlertDialogTitle>删除这条尿布记录？</AlertDialogTitle>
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
