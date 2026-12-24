"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertBabyAccess } from "@/lib/access";
import { requireUserForAction } from "@/lib/auth";
import { combineDateTime, monthRange, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  diaperInputSchema,
  feedingInputSchema,
  firstZodError,
  sleepInputSchema,
} from "@/lib/validators";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function fail(error: unknown): ActionResult {
  if (error instanceof z.ZodError) return { ok: false, error: firstZodError(error) };
  if (error instanceof Error) return { ok: false, error: error.message };
  return { ok: false, error: "操作失败，请稍后重试" };
}

/* ================= 喂养 ================= */

export async function saveFeedingAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = feedingInputSchema.parse(input);
    await assertBabyAccess(data.babyId, user.id);
    const fedAt = combineDateTime(data.date, data.time);

    if (data.id) {
      const existing = await prisma.feedingRecord.findUnique({ where: { id: data.id } });
      if (!existing) return { ok: false, error: "记录不存在或已删除" };
      await assertBabyAccess(existing.babyId, user.id);
      const record = await prisma.feedingRecord.update({
        where: { id: data.id },
        data: { fedAt, type: data.type, amountMl: data.amountMl },
      });
      revalidatePath("/");
      return { ok: true, id: record.id };
    }

    const record = await prisma.feedingRecord.create({
      data: {
        babyId: data.babyId,
        userId: user.id,
        fedAt,
        type: data.type,
        amountMl: data.amountMl,
      },
    });
    revalidatePath("/");
    return { ok: true, id: record.id };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteFeedingAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const existing = await prisma.feedingRecord.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "记录不存在或已删除" };
    await assertBabyAccess(existing.babyId, user.id);
    await prisma.feedingRecord.delete({ where: { id } });
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/* ================= 尿布 ================= */

export async function saveDiaperAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = diaperInputSchema.parse(input);
    await assertBabyAccess(data.babyId, user.id);
    const happenedAt = combineDateTime(data.date, data.time);
    const color = data.kind === "PEE" ? null : data.color ?? "YELLOW";

    if (data.id) {
      const existing = await prisma.diaperRecord.findUnique({ where: { id: data.id } });
      if (!existing) return { ok: false, error: "记录不存在或已删除" };
      await assertBabyAccess(existing.babyId, user.id);
      const record = await prisma.diaperRecord.update({
        where: { id: data.id },
        data: { happenedAt, kind: data.kind, color, amount: data.amount },
      });
      revalidatePath("/");
      return { ok: true, id: record.id };
    }

    const record = await prisma.diaperRecord.create({
      data: {
        babyId: data.babyId,
        userId: user.id,
        happenedAt,
        kind: data.kind,
        color,
        amount: data.amount,
      },
    });
    revalidatePath("/");
    return { ok: true, id: record.id };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteDiaperAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const existing = await prisma.diaperRecord.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "记录不存在或已删除" };
    await assertBabyAccess(existing.babyId, user.id);
    await prisma.diaperRecord.delete({ where: { id } });
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/* ================= 睡眠 ================= */

export async function saveSleepAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const data = sleepInputSchema.parse(input);
    await assertBabyAccess(data.babyId, user.id);

    const startAt = combineDateTime(data.startDate, data.startTime);
    const endAt = data.endTime && data.endDate ? combineDateTime(data.endDate, data.endTime) : null;
    if (endAt && endAt.getTime() <= startAt.getTime()) {
      return { ok: false, error: "醒来时间需晚于入睡时间" };
    }

    if (data.id) {
      const existing = await prisma.sleepRecord.findUnique({ where: { id: data.id } });
      if (!existing) return { ok: false, error: "记录不存在或已删除" };
      await assertBabyAccess(existing.babyId, user.id);
      if (!endAt) {
        const ongoing = await prisma.sleepRecord.findFirst({
          where: { babyId: existing.babyId, endAt: null, NOT: { id: data.id } },
        });
        if (ongoing) return { ok: false, error: "已有进行中的睡眠，请先结束" };
      }
      const record = await prisma.sleepRecord.update({
        where: { id: data.id },
        data: { startAt, endAt, direction: data.direction },
      });
      revalidatePath("/");
      return { ok: true, id: record.id };
    }

    if (!endAt) {
      const ongoing = await prisma.sleepRecord.findFirst({
        where: { babyId: data.babyId, endAt: null },
      });
      if (ongoing) return { ok: false, error: "已有进行中的睡眠，请先结束" };
    }

    const record = await prisma.sleepRecord.create({
      data: {
        babyId: data.babyId,
        userId: user.id,
        startAt,
        endAt,
        direction: data.direction,
      },
    });
    revalidatePath("/");
    return { ok: true, id: record.id };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteSleepAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const existing = await prisma.sleepRecord.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "记录不存在或已删除" };
    await assertBabyAccess(existing.babyId, user.id);
    await prisma.sleepRecord.delete({ where: { id } });
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function wakeSleepAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUserForAction();
    const existing = await prisma.sleepRecord.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "记录不存在或已删除" };
    await assertBabyAccess(existing.babyId, user.id);
    if (existing.endAt) return { ok: true, id: existing.id };

    let endAt = new Date();
    if (endAt.getTime() <= existing.startAt.getTime()) {
      endAt = new Date(existing.startAt.getTime() + 60_000);
    }
    await prisma.sleepRecord.update({ where: { id }, data: { endAt } });
    revalidatePath("/");
    return { ok: true, id };
  } catch (error) {
    return fail(error);
  }
}

/* ================= 日历圆点 ================= */

export async function getMarkedDatesAction(
  babyId: string,
  year: number,
  month: number
): Promise<{ ok: true; dates: string[] } | { ok: false; error: string }> {
  try {
    const user = await requireUserForAction();
    await assertBabyAccess(babyId, user.id);
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      return { ok: false, error: "月份不正确" };
    }
    const { start, end } = monthRange(year, month);
    const [feedings, diapers, sleeps, ongoing] = await Promise.all([
      prisma.feedingRecord.findMany({
        where: { babyId, fedAt: { gte: start, lt: end } },
        select: { fedAt: true },
      }),
      prisma.diaperRecord.findMany({
        where: { babyId, happenedAt: { gte: start, lt: end } },
        select: { happenedAt: true },
      }),
      prisma.sleepRecord.findMany({
        where: { babyId, startAt: { gte: start, lt: end } },
        select: { startAt: true },
      }),
      prisma.sleepRecord.findFirst({
        where: { babyId, endAt: null },
        select: { startAt: true },
      }),
    ]);
    const set = new Set<string>();
    for (const r of feedings) set.add(toDateKey(r.fedAt));
    for (const r of diapers) set.add(toDateKey(r.happenedAt));
    for (const r of sleeps) set.add(toDateKey(r.startAt));
    if (ongoing) set.add(toDateKey(ongoing.startAt));
    return { ok: true, dates: Array.from(set).sort() };
  } catch (error) {
    const message = error instanceof Error ? error.message : "加载失败";
    return { ok: false, error: message };
  }
}
