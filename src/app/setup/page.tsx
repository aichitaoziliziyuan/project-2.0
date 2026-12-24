import { redirect } from "next/navigation";
import SetupClient from "@/components/setup-client";
import { getContext } from "@/lib/auth";

export default async function SetupPage() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (ctx.family && ctx.baby) redirect("/");
  return <SetupClient hasFamily={Boolean(ctx.family)} userName={ctx.user.name} />;
}
