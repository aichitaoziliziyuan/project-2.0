"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertBabyAccess } from "@/lib/access";
import { requireUserForAction } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bodyInputSchema, firstZodError } from "@/lib/validators";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function fail(error: unknown): ActionResult {
  if (error instanceof z.ZodError) return { ok: false, error: firstZodError(error) };
  if (error instanceof Error) return { ok: false, error: error.message };
  return { ok: false, error: "操作失败，请稍后重试" };
}

export async function saveBodyAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = bodyInputSchema.parse(input);
    await assertBabyAccess(data.babyId, user.id);

    const values = {
      weightKg: data.weightKg ?? null,
      heightCm: data.heightCm ?? null,
      headCm: data.headCm ?? null,
    };

    const record = await prisma.bodyRecord.upsert({
      where: {
        babyId_measuredDate: { babyId: data.babyId, measuredDate: data.measuredDate },
      },
      create: {
        babyId: data.babyId,
        measuredDate: data.measuredDate,
        ...values,
      },
      update: values,
    });
    revalidatePath("/");
    return { ok: true, id: record.id };
  } catch (error) {
    return fail(error);
  }
}
