import Link from "next/link";
import { redirect } from "next/navigation";
import { Moon } from "lucide-react";
import AuthForm from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5 py-10">
      <div className="w-full max-w-[380px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f3a986] to-[#e98a6b] text-white shadow-[0_10px_22px_rgba(233,138,107,0.32)]">
            <Moon className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">宝宝成长记</h1>
          <p className="mt-1.5 text-xs text-muted-foreground">喂养 · 尿布 · 睡眠，简单记下每一天</p>
        </div>
        <div className="rounded-[28px] border border-border bg-white/85 p-6 shadow-[0_16px_40px_rgba(75,58,49,0.08)]">
          <AuthForm mode="login" />
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          还没有账号？{" "}
          <Link href="/register" className="font-bold text-primary-dark hover:underline">
            去注册
          </Link>
        </p>
      </div>
    </main>
  );
}
