import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { getSessionUserId } from "./session";

export const getCurrentUser = cache(async () => {
  const id = await getSessionUserId();
  if (!id) return null;
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, createdAt: true },
  });
});

export const getContext = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const membership = await prisma.familyMember.findFirst({
    where: { userId: user.id },
    include: {
      family: {
        include: {
          babies: { orderBy: { createdAt: "asc" } },
          _count: { select: { members: true } },
        },
      },
    },
  });

  if (!membership) {
    return { user, family: null, role: null, babies: [], baby: null };
  }

  const babies = membership.family.babies;
  const store = await cookies();
  const cookieBabyId = store.get("currentBabyId")?.value;
  const baby = babies.find((b) => b.id === cookieBabyId) ?? babies[0] ?? null;

  return {
    user,
    family: membership.family,
    role: membership.role,
    babies,
    baby,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireUserForAction() {
  const user = await getCurrentUser();
  if (!user) throw new Error("请先登录");
  return user;
}

export async function requireAppContext() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (!ctx.family) redirect("/setup");
  if (!ctx.baby) redirect("/setup");
  return {
    user: ctx.user,
    family: ctx.family,
    role: ctx.role!,
    babies: ctx.babies,
    baby: ctx.baby,
  };
}
