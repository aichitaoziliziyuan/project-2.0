"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction, registerAction } from "@/app/actions/auth";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res =
        mode === "login"
          ? await loginAction({ email, password })
          : await registerAction({ name, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(mode === "register" ? "/setup" : "/");
      router.refresh();
    } catch {
      setError("操作失败，请稍后重试");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      {mode === "register" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">昵称</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="怎么称呼你"
            autoComplete="name"
            maxLength={30}
          />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">邮箱</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          autoComplete="email"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">密码</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "register" ? "至少 6 位" : "请输入密码"}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
        />
      </div>

      {error && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="mt-1 h-12 w-full" disabled={pending}>
        {pending ? "请稍候…" : mode === "login" ? "登录" : "注册并开始"}
      </Button>
    </form>
  );
}
