"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createBabyAction,
  createFamilyAndBabyAction,
  joinFamilyAction,
} from "@/app/actions/family";
import { todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

function GenderPicker({
  value,
  onChange,
}: {
  value: "MALE" | "FEMALE" | null;
  onChange: (v: "MALE" | "FEMALE" | null) => void;
}) {
  const options: { v: "MALE" | "FEMALE" | null; label: string }[] = [
    { v: "MALE", label: "男宝" },
    { v: "FEMALE", label: "女宝" },
    { v: null, label: "暂不填" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((opt) => (
        <button
          key={String(opt.v)}
          type="button"
          onClick={() => onChange(opt.v)}
          className={cn(
            "rounded-xl border px-2 py-2 text-xs font-bold transition",
            value === opt.v
              ? "border-primary bg-[#fce3d6] text-primary-dark"
              : "border-border bg-card text-[#6b584d] hover:bg-muted/40"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function BirthDateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-1.5">
      <span className="text-xs font-semibold text-muted-foreground">出生日期</span>
      <Input
        type="date"
        value={value}
        max={todayKey()}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-auto border-0 bg-transparent px-1 text-right text-sm font-bold shadow-none focus-visible:ring-0"
      />
    </div>
  );
}

export default function SetupClient({
  hasFamily,
  userName,
}: {
  hasFamily: boolean;
  userName: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [familyName, setFamilyName] = useState("我的家庭");
  const [babyName, setBabyName] = useState("");
  const [birthDate, setBirthDate] = useState(todayKey());
  const [gender, setGender] = useState<"MALE" | "FEMALE" | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setPending(true);
    setError("");
    try {
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("操作失败，请稍后重试");
    } finally {
      setPending(false);
    }
  }

  const babyFields = (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="babyName">宝宝昵称</Label>
        <Input
          id="babyName"
          value={babyName}
          onChange={(e) => setBabyName(e.target.value)}
          placeholder="比如：小糯米"
          maxLength={30}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>出生日期</Label>
        <BirthDateField value={birthDate} onChange={setBirthDate} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>性别（选填）</Label>
        <GenderPicker value={gender} onChange={setGender} />
      </div>
    </div>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f3a986] to-[#e98a6b] text-white shadow-[0_10px_22px_rgba(233,138,107,0.32)]">
            <Moon className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">
            {hasFamily ? "添加宝宝" : "开始使用"}
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {userName}，{hasFamily ? "为家庭添加一个宝宝档案" : "创建家庭并添加宝宝，或输入邀请码加入家人的家庭"}
          </p>
        </div>

        <div className="rounded-[28px] border border-border bg-white/85 p-6 shadow-[0_16px_40px_rgba(75,58,49,0.08)]">
          {hasFamily ? (
            <form
              className="flex flex-col gap-3"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submit(() => createBabyAction({ name: babyName, birthDate, gender }));
              }}
            >
              {babyFields}
              {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
              <Button type="submit" size="lg" className="h-12 w-full" disabled={pending || !babyName.trim()}>
                {pending ? "请稍候…" : "保存并进入"}
              </Button>
            </form>
          ) : (
            <Tabs value={mode} onValueChange={(v) => { setMode(v as "create" | "join"); setError(""); }}>
              <TabsList className="mb-4">
                <TabsTrigger value="create">创建家庭</TabsTrigger>
                <TabsTrigger value="join">加入家庭</TabsTrigger>
              </TabsList>

              <TabsContent value="create">
                <form
                  className="flex flex-col gap-3"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(() => createFamilyAndBabyAction({ familyName, babyName, birthDate, gender }));
                  }}
                >
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="familyName">家庭名称</Label>
                    <Input
                      id="familyName"
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      placeholder="我的家庭"
                      maxLength={30}
                    />
                  </div>
                  {babyFields}
                  {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
                  <Button
                    type="submit"
                    size="lg"
                    className="h-12 w-full"
                    disabled={pending || !babyName.trim() || !familyName.trim()}
                  >
                    {pending ? "请稍候…" : "创建并进入"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="join">
                <form
                  className="flex flex-col gap-3"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(() => joinFamilyAction({ inviteCode }));
                  }}
                >
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="inviteCode">家庭邀请码</Label>
                    <Input
                      id="inviteCode"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="输入 8 位邀请码"
                      maxLength={12}
                      className="font-mono uppercase tracking-[0.18em]"
                    />
                  </div>
                  <div className="flex items-start gap-2 rounded-2xl bg-muted/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-dark" />
                    向已创建家庭的家人索要邀请码；加入后即可看到同一份宝宝记录。
                  </div>
                  {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
                  <Button
                    type="submit"
                    size="lg"
                    className="h-12 w-full"
                    disabled={pending || inviteCode.trim().length < 6}
                  >
                    {pending ? "请稍候…" : "加入家庭"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </main>
  );
}
