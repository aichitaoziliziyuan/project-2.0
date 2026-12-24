"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { firstZodError, loginSchema, registerSchema } from "@/lib/validators";

type ActionResult = { ok: true } | { ok: false; error: string };

function fail(error: unknown): ActionResult {
  if (error instanceof z.ZodError) return { ok: false, error: firstZodError(error) };
  if (error instanceof Error) return { ok: false, error: error.message };
  return { ok: false, error: "操作失败，请稍后重试" };
}

export async function registerAction(input: unknown): Promise<ActionResult> {
  try {
    const data = registerSchema.parse(input);
    const email = data.email.toLowerCase();
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return { ok: false, error: "该邮箱已注册，请直接登录" };

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, name: data.name },
    });
    await createSession(user.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function loginAction(input: unknown): Promise<ActionResult> {
  try {
    const data = loginSchema.parse(input);
    const email = data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { ok: false, error: "邮箱或密码不正确" };
    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) return { ok: false, error: "邮箱或密码不正确" };
    await createSession(user.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
