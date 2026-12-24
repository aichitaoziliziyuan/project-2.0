"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, LogOut, Plus, Users } from "lucide-react";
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
import { createBabyAction, switchBabyAction } from "@/app/actions/family";
import { logoutAction } from "@/app/actions/auth";
import { calcAgeText, todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

type FamilyCtx = {
  user: { name: string; email: string };
  family: { id: string; name: string; inviteCode: string; memberCount: number };
  babies: { id: string; name: string; birthDate: string; gender: string | null }[];
  baby: { id: string; name: string; birthDate: string; gender: string | null };
};

export default function FamilyDialog({
  open,
  onOpenChange,
  ctx,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ctx: FamilyCtx;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState(todayKey());
  const [gender, setGender] = useState<"MALE" | "FEMALE" | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(ctx.family.inviteCode);
      setCopied(true);
      toast.success("邀请码已复制");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("复制失败，请手动选择复制");
    }
  }

  async function switchBaby(id: string) {
    if (id === ctx.baby.id) return;
    setSwitchingId(id);
    try {
      const res = await switchBabyAction(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("已切换宝宝");
      onOpenChange(false);
      router.refresh();
    } finally {
      setSwitchingId(null);
    }
  }

  async function handleCreateBaby(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res = await createBabyAction({ name, birthDate, gender });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success("已添加宝宝并切换");
      setAdding(false);
      setName("");
      setGender(null);
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("添加失败，请稍后重试");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>宝宝与家庭</DialogTitle>
        </DialogHeader>
        <DialogDescription className="sr-only">切换宝宝、邀请家人与退出登录</DialogDescription>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Users className="h-3.5 w-3.5 text-primary-dark" />
              {ctx.family.name}
            </div>
            <div className="mt-1 text-[10px] text-muted-foreground">
              {ctx.user.name} · 共 {ctx.family.memberCount} 位成员
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="rounded-xl border border-dashed border-primary/50 bg-[#fce3d6]/60 px-2.5 py-1.5 font-mono text-[13px] font-extrabold tracking-[0.12em] text-primary-dark">
              {ctx.family.inviteCode}
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f6eee3] text-[#7d6859] transition active:scale-95"
              aria-label="复制邀请码"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-muted-foreground">
          家人注册后输入上面的 8 位邀请码即可加入，共享同一份记录。
        </p>

        <div className="mb-2 mt-3 flex items-center justify-between px-0.5 text-xs font-bold text-[#6b584d]">
          <span>宝宝</span>
          <span className="text-[10px] font-medium text-muted-foreground">点击切换当前宝宝</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {ctx.babies.map((b) => {
            const current = b.id === ctx.baby.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => switchBaby(b.id)}
                disabled={switchingId !== null}
                className={cn(
                  "flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition",
                  current
                    ? "border-primary bg-[#fce3d6]/60"
                    : "border-border bg-card hover:bg-muted/40"
                )}
              >
                <div>
                  <div className="text-[13px] font-bold">{b.name}</div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">{calcAgeText(b.birthDate)}</div>
                </div>
                {current ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">当前</span>
                ) : (
                  <span className="text-[11px] font-bold text-primary-dark">
                    {switchingId === b.id ? "切换中…" : "切换"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {adding ? (
          <form onSubmit={handleCreateBaby} className="mt-3 rounded-2xl border border-border bg-card p-3">
            <div className="mb-2 text-xs font-bold text-[#6b584d]">添加宝宝</div>
            <div className="flex flex-col gap-2">
              <Input
                placeholder="宝宝昵称"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                autoFocus
              />
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground">出生日期</span>
                <Input
                  type="date"
                  value={birthDate}
                  max={todayKey()}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="h-8 w-auto border-0 bg-transparent px-1 text-right text-xs font-bold shadow-none focus-visible:ring-0"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { v: "MALE" as const, label: "男宝" },
                  { v: "FEMALE" as const, label: "女宝" },
                  { v: null, label: "暂不填" },
                ]).map((opt) => (
                  <button
                    key={String(opt.v)}
                    type="button"
                    onClick={() => setGender(opt.v)}
                    className={cn(
                      "rounded-xl border px-2 py-1.5 text-xs font-bold transition",
                      gender === opt.v
                        ? "border-primary bg-[#fce3d6] text-primary-dark"
                        : "border-border bg-card text-[#6b584d]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}
            <div className="mt-3 flex gap-2">
              <Button type="button" variant="outline" className="h-9 flex-1" onClick={() => { setAdding(false); setError(""); }}>
                取消
              </Button>
              <Button type="submit" className="h-9 flex-1" disabled={pending || !name.trim()}>
                {pending ? "保存中…" : "保存并切换"}
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="mt-3 h-10 w-full border-dashed"
            onClick={() => { setAdding(true); setBirthDate(todayKey()); }}
          >
            <Plus className="h-4 w-4" />
            添加宝宝
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          className="mt-2 h-10 w-full text-muted-foreground hover:bg-muted/60"
          onClick={() => logoutAction()}
        >
          <LogOut className="h-4 w-4" />
          退出登录
        </Button>
      </DialogContent>
    </Dialog>
  );
}
