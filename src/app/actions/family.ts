"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { assertBabyAccess } from "@/lib/access";
import { requireUserForAction } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createBabySchema,
  createFamilySchema,
  firstZodError,
  joinFamilySchema,
} from "@/lib/validators";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function fail(error: unknown): ActionResult {
  if (error instanceof z.ZodError) return { ok: false, error: firstZodError(error) };
  if (error instanceof Error) return { ok: false, error: error.message };
  return { ok: false, error: "操作失败，请稍后重试" };
}

async function generateInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    let code = "";
    for (let i = 0; i < 8; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    const exists = await prisma.family.findUnique({ where: { inviteCode: code } });
    if (!exists) return code;
  }
  throw new Error("邀请码生成失败，请重试");
}

async function setCurrentBaby(babyId: string) {
  const store = await cookies();
  store.set("currentBabyId", babyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

function parseBirthDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00+08:00`);
}

export async function createFamilyAndBabyAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = createFamilySchema.parse(input);

    const existing = await prisma.familyMember.findFirst({ where: { userId: user.id } });
    if (existing) return { ok: false, error: "你已经加入了一个家庭" };

    const inviteCode = await generateInviteCode();
    const result = await prisma.$transaction(async (tx) => {
      const family = await tx.family.create({
        data: { name: data.familyName, ownerId: user.id, inviteCode },
      });
      await tx.familyMember.create({
        data: { familyId: family.id, userId: user.id, role: "OWNER" },
      });
      const baby = await tx.baby.create({
        data: {
          familyId: family.id,
          name: data.babyName,
          birthDate: parseBirthDate(data.birthDate),
          gender: data.gender ?? null,
        },
      });
      return { family, baby };
    });

    await setCurrentBaby(result.baby.id);
    revalidatePath("/");
    return { ok: true, id: result.baby.id };
  } catch (error) {
    return fail(error);
  }
}

export async function joinFamilyAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = joinFamilySchema.parse(input);
    const code = data.inviteCode.trim().toUpperCase();

    const family = await prisma.family.findUnique({
      where: { inviteCode: code },
      include: { babies: { orderBy: { createdAt: "asc" } } },
    });
    if (!family) return { ok: false, error: "邀请码无效，请检查后重试" };

    const existing = await prisma.familyMember.findFirst({ where: { userId: user.id } });
    if (existing && existing.familyId !== family.id) {
      return { ok: false, error: "你已加入其他家庭，暂不支持加入多个家庭" };
    }
    if (!existing) {
      await prisma.familyMember.create({
        data: { familyId: family.id, userId: user.id, role: "MEMBER" },
      });
    }
    if (family.babies[0]) await setCurrentBaby(family.babies[0].id);
    revalidatePath("/");
    return { ok: true, id: family.id };
  } catch (error) {
    return fail(error);
  }
}

export async function createBabyAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = createBabySchema.parse(input);
    const membership = await prisma.familyMember.findFirst({ where: { userId: user.id } });
    if (!membership) return { ok: false, error: "请先创建或加入家庭" };

    const baby = await prisma.baby.create({
      data: {
        familyId: membership.familyId,
        name: data.name,
        birthDate: parseBirthDate(data.birthDate),
        gender: data.gender ?? null,
      },
    });
    await setCurrentBaby(baby.id);
    revalidatePath("/");
    return { ok: true, id: baby.id };
  } catch (error) {
    return fail(error);
  }
}

export async function switchBabyAction(babyId: string): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    await assertBabyAccess(babyId, user.id);
    await setCurrentBaby(babyId);
    revalidatePath("/");
    return { ok: true, id: babyId };
  } catch (error) {
    return fail(error);
  }
}
