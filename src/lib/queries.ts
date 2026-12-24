import type {
  DiaperAmount,
  DiaperColor,
  DiaperKind,
  FeedingType,
  SleepDirection,
} from "./constants";
import { dayRange, monthRange, parseDateKey, toDateKey, todayKey } from "./dates";
import { prisma } from "./db";

export type FeedingItem = {
  id: string;
  fedAt: string;
  type: FeedingType;
  amountMl: number;
};

export type DiaperItem = {
  id: string;
  happenedAt: string;
  kind: DiaperKind;
  color: DiaperColor | null;
  amount: DiaperAmount;
};

export type SleepItem = {
  id: string;
  startAt: string;
  endAt: string | null;
  direction: SleepDirection;
};

export type BodyItem = {
  id: string;
  measuredDate: string;
  weightKg: number | null;
  heightCm: number | null;
  headCm: number | null;
  updatedAt: string;
};

export type Defaults = {
  feeding: { type: FeedingType; amountMl: number };
  diaper: { kind: DiaperKind; color: DiaperColor; amount: DiaperAmount };
  sleep: { direction: SleepDirection };
};

export type HomeData = {
  feeding: FeedingItem[];
  diaper: DiaperItem[];
  sleep: SleepItem[];
  ongoing: SleepItem | null;
  bodyRecords: BodyItem[];
  markedDates: string[];
  defaults: Defaults;
};

export async function getHomeData(babyId: string, selectedDate: string): Promise<HomeData> {
  const today = todayKey();
  const { start, end } = dayRange(selectedDate);
  const { year, month } = parseDateKey(selectedDate);
  const mr = monthRange(year, month);

  const [
    feedings,
    diapers,
    sleeps,
    ongoing,
    bodyRecords,
    markedFeedings,
    markedDiapers,
    markedSleeps,
    lastFeeding,
    lastDiaper,
    lastSleep,
  ] = await Promise.all([
    prisma.feedingRecord.findMany({
      where: { babyId, fedAt: { gte: start, lt: end } },
      orderBy: { fedAt: "desc" },
    }),
    prisma.diaperRecord.findMany({
      where: { babyId, happenedAt: { gte: start, lt: end } },
      orderBy: { happenedAt: "desc" },
    }),
    prisma.sleepRecord.findMany({
      where: { babyId, startAt: { gte: start, lt: end }, endAt: { not: null } },
      orderBy: { startAt: "desc" },
    }),
    prisma.sleepRecord.findFirst({
      where: { babyId, endAt: null },
      orderBy: { startAt: "desc" },
    }),
    prisma.bodyRecord.findMany({
      where: { babyId },
      orderBy: { measuredDate: "desc" },
      take: 120,
    }),
    prisma.feedingRecord.findMany({
      where: { babyId, fedAt: { gte: mr.start, lt: mr.end } },
      select: { fedAt: true },
    }),
    prisma.diaperRecord.findMany({
      where: { babyId, happenedAt: { gte: mr.start, lt: mr.end } },
      select: { happenedAt: true },
    }),
    prisma.sleepRecord.findMany({
      where: { babyId, startAt: { gte: mr.start, lt: mr.end } },
      select: { startAt: true },
    }),
    prisma.feedingRecord.findFirst({
      where: { babyId },
      orderBy: { fedAt: "desc" },
    }),
    prisma.diaperRecord.findFirst({
      where: { babyId },
      orderBy: { happenedAt: "desc" },
    }),
    prisma.sleepRecord.findFirst({
      where: { babyId },
      orderBy: { startAt: "desc" },
    }),
  ]);

  const ongoingForView =
    ongoing && (selectedDate === today || toDateKey(ongoing.startAt) === selectedDate)
      ? ongoing
      : null;

  const marked = new Set<string>();
  for (const r of markedFeedings) marked.add(toDateKey(r.fedAt));
  for (const r of markedDiapers) marked.add(toDateKey(r.happenedAt));
  for (const r of markedSleeps) marked.add(toDateKey(r.startAt));
  if (ongoing) marked.add(toDateKey(ongoing.startAt));

  return {
    feeding: feedings.map((r) => ({
      id: r.id,
      fedAt: r.fedAt.toISOString(),
      type: r.type as FeedingType,
      amountMl: r.amountMl,
    })),
    diaper: diapers.map((r) => ({
      id: r.id,
      happenedAt: r.happenedAt.toISOString(),
      kind: r.kind as DiaperKind,
      color: (r.color as DiaperColor | null) ?? null,
      amount: r.amount as DiaperAmount,
    })),
    sleep: sleeps.map((r) => ({
      id: r.id,
      startAt: r.startAt.toISOString(),
      endAt: r.endAt ? r.endAt.toISOString() : null,
      direction: r.direction as SleepDirection,
    })),
    ongoing: ongoingForView
      ? {
          id: ongoingForView.id,
          startAt: ongoingForView.startAt.toISOString(),
          endAt: null,
          direction: ongoingForView.direction as SleepDirection,
        }
      : null,
    bodyRecords: bodyRecords.map((r) => ({
      id: r.id,
      measuredDate: r.measuredDate,
      weightKg: r.weightKg,
      heightCm: r.heightCm,
      headCm: r.headCm,
      updatedAt: r.updatedAt.toISOString(),
    })),
    markedDates: Array.from(marked).sort(),
    defaults: {
      feeding: {
        type: (lastFeeding?.type as FeedingType) ?? "BREAST",
        amountMl: lastFeeding?.amountMl ?? 90,
      },
      diaper: {
        kind: (lastDiaper?.kind as DiaperKind) ?? "PEE",
        color: (lastDiaper?.color as DiaperColor | null) ?? "YELLOW",
        amount: (lastDiaper?.amount as DiaperAmount) ?? "MEDIUM",
      },
      sleep: {
        direction: (lastSleep?.direction as SleepDirection) ?? "BACK",
      },
    },
  };
}
