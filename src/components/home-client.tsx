"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Droplet, Milk, Moon, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { wakeSleepAction } from "@/app/actions/records";
import {
  DIAPER_AMOUNT_LABELS,
  DIAPER_COLOR_LABELS,
  DIAPER_KIND_LABELS,
  FEEDING_LABELS,
  SLEEP_DIRECTION_FULL,
} from "@/lib/constants";
import {
  calcAgeText,
  formatDateLabel,
  formatDuration,
  formatDurationCompact,
  formatShortDate,
  formatTime,
  getWeekdayLabel,
} from "@/lib/dates";
import type { DiaperItem, FeedingItem, HomeData, SleepItem } from "@/lib/queries";
import { cn } from "@/lib/utils";
import AutoRefresh from "./auto-refresh";
import BodyDialog from "./body-dialog";
import CalendarDialog from "./calendar-dialog";
import DiaperDialog from "./diaper-dialog";
import FamilyDialog from "./family-dialog";
import FeedingDialog from "./feeding-dialog";
import OngoingCard from "./ongoing-card";
import SleepDialog from "./sleep-dialog";

type HomeCtx = {
  user: { name: string; email: string };
  family: { id: string; name: string; inviteCode: string; memberCount: number };
  babies: { id: string; name: string; birthDate: string; gender: string | null }[];
  baby: { id: string; name: string; birthDate: string; gender: string | null };
};

type TabValue = "feeding" | "diaper" | "sleep";

type DialogState =
  | { kind: "feeding"; record?: FeedingItem }
  | { kind: "diaper"; record?: DiaperItem }
  | { kind: "sleep"; record?: SleepItem }
  | { kind: "body" }
  | { kind: "calendar" }
  | { kind: "family" }
  | null;

function RecShell({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-[18px] border border-[#f0e4d6]/85 bg-white px-2.5 py-2 text-left shadow-[0_2px_8px_rgba(75,58,49,0.03)] transition hover:bg-muted/20 active:scale-[0.99]"
    >
      {children}
    </button>
  );
}

function FeedingCard({ item, onEdit }: { item: FeedingItem; onEdit: (item: FeedingItem) => void }) {
  const Icon = item.type === "WATER" ? Droplet : Milk;
  return (
    <RecShell onClick={() => onEdit(item)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdece5] text-primary-dark">
        <Icon className="h-[19px] w-[19px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold">{FEEDING_LABELS[item.type]}</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">{item.amountMl} ml</div>
      </div>
      <div className="shrink-0 text-xs font-bold tabular-nums text-[#6b584d]">{formatTime(item.fedAt)}</div>
    </RecShell>
  );
}

function DiaperCard({ item, onEdit }: { item: DiaperItem; onEdit: (item: DiaperItem) => void }) {
  const parts: string[] = [];
  if (item.kind !== "PEE" && item.color) parts.push(`颜色 ${DIAPER_COLOR_LABELS[item.color]}`);
  parts.push(`量 ${DIAPER_AMOUNT_LABELS[item.amount]}`);
  return (
    <RecShell onClick={() => onEdit(item)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff4d9] text-[#b4812c]">
        <Droplet className="h-[19px] w-[19px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold">{DIAPER_KIND_LABELS[item.kind]}</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">{parts.join(" · ")}</div>
      </div>
      <div className="shrink-0 text-xs font-bold tabular-nums text-[#6b584d]">{formatTime(item.happenedAt)}</div>
    </RecShell>
  );
}

function SleepCard({ item, onEdit }: { item: SleepItem; onEdit: (item: SleepItem) => void }) {
  const minutes = item.endAt
    ? Math.max(0, (new Date(item.endAt).getTime() - new Date(item.startAt).getTime()) / 60000)
    : 0;
  return (
    <RecShell onClick={() => onEdit(item)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lilac-soft text-[#7b67a3]">
        <Moon className="h-[19px] w-[19px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold">睡眠</div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">
          {SLEEP_DIRECTION_FULL[item.direction]} · {formatDuration(minutes)}
        </div>
      </div>
      <div className="shrink-0 text-right text-xs font-bold tabular-nums text-[#6b584d]">
        {formatTime(item.startAt)}
        {item.endAt && <div className="mt-0.5 text-[9px] font-medium text-muted-foreground">– {formatTime(item.endAt)}</div>}
      </div>
    </RecShell>
  );
}

function EmptyState({ label, isToday }: { label: string; isToday: boolean }) {
  return (
    <div className="rounded-[18px] border border-dashed border-border bg-white/40 px-4 py-7 text-center text-xs leading-relaxed text-muted-foreground">
      {isToday ? `今天还没有${label}记录，点上方按钮记下第一条` : `这一天没有${label}记录`}
    </div>
  );
}

function AddButtons({
  variant,
  onAdd,
}: {
  variant: "mobile" | "desktop";
  onAdd: (kind: TabValue) => void;
}) {
  const base =
    variant === "mobile"
      ? "relative flex h-[68px] flex-col items-center justify-center gap-1 rounded-[22px] text-[13px] font-bold tracking-wide transition active:scale-[0.98]"
      : "relative flex h-[52px] w-[128px] items-center justify-center gap-1.5 rounded-[17px] text-[13px] font-extrabold tracking-wide transition active:scale-[0.98]";
  const plus =
    variant === "mobile"
      ? "absolute right-2 top-2 flex h-[17px] w-[17px] items-center justify-center rounded-full text-[13px] font-bold leading-none"
      : "absolute right-2 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full text-[11px] font-bold leading-none";
  const icon = variant === "mobile" ? "h-[23px] w-[23px]" : "h-5 w-5";

  return (
    <>
      <button
        type="button"
        onClick={() => onAdd("feeding")}
        className={cn(base, "bg-gradient-to-br from-[#f09b7d] to-[#e98a6b] text-white shadow-[0_10px_20px_rgba(233,138,107,0.3)]")}
      >
        <Milk className={icon} />
        喂养
        <span className={cn(plus, "bg-white/25")}>+</span>
      </button>
      <button
        type="button"
        onClick={() => onAdd("diaper")}
        className={cn(base, "border border-butter-deep bg-butter-soft text-amber-ink")}
      >
        <Droplet className={icon} />
        尿布
        <span className={cn(plus, "bg-[#fbe6b4]")}>+</span>
      </button>
      <button
        type="button"
        onClick={() => onAdd("sleep")}
        className={cn(base, "border border-lilac-line bg-lilac-soft text-lilac-ink")}
      >
        <Moon className={icon} />
        睡眠
        <span className={cn(plus, "bg-[#e2d6f0]")}>+</span>
      </button>
    </>
  );
}

export default function HomeClient({
  ctx,
  selectedDate,
  today,
  data,
}: {
  ctx: HomeCtx;
  selectedDate: string;
  today: string;
  data: HomeData;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabValue>("feeding");
  const [dialog, setDialog] = useState<DialogState>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("baby2-tab");
      if (saved === "feeding" || saved === "diaper" || saved === "sleep") setTab(saved);
    } catch {
      // ignore
    }
  }, []);

  function changeTab(value: string) {
    const next = value as TabValue;
    setTab(next);
    try {
      window.localStorage.setItem("baby2-tab", next);
    } catch {
      // ignore
    }
  }

  const isToday = selectedDate === today;
  const baby = ctx.baby;
  const feedingTotal = data.feeding.reduce((sum, r) => sum + r.amountMl, 0);
  const sleepCount = data.sleep.length + (data.ongoing ? 1 : 0);
  const sleepMinutes = data.sleep.reduce((sum, r) => {
    if (!r.endAt) return sum;
    return sum + Math.max(0, (new Date(r.endAt).getTime() - new Date(r.startAt).getTime()) / 60000);
  }, 0);
  const latestBody = data.bodyRecords[0] ?? null;

  function goDate(dateKey: string) {
    setDialog(null);
    router.push(dateKey === today ? "/" : `/?date=${dateKey}`);
  }

  async function handleWake() {
    if (!data.ongoing) return;
    const res = await wakeSleepAction(data.ongoing.id);
    if (res.ok) {
      toast.success("已结束睡眠");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  const feedingList = data.feeding.length ? (
    data.feeding.map((item) => (
      <FeedingCard key={item.id} item={item} onEdit={(r) => setDialog({ kind: "feeding", record: r })} />
    ))
  ) : (
    <EmptyState label="喂养" isToday={isToday} />
  );

  const diaperList = data.diaper.length ? (
    data.diaper.map((item) => (
      <DiaperCard key={item.id} item={item} onEdit={(r) => setDialog({ kind: "diaper", record: r })} />
    ))
  ) : (
    <EmptyState label="尿布" isToday={isToday} />
  );

  const sleepList = data.sleep.length ? (
    data.sleep.map((item) => (
      <SleepCard key={item.id} item={item} onEdit={(r) => setDialog({ kind: "sleep", record: r })} />
    ))
  ) : (
    <EmptyState label="睡眠" isToday={isToday} />
  );

  return (
    <main className="min-h-screen bg-cream">
      <AutoRefresh />
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-3 wide:px-6 wide:pb-6 wide:pt-6">
        <header>
          <div className="flex items-start justify-between gap-3 wide:items-center">
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setDialog({ kind: "family" })}
                className="flex items-center gap-1 text-[11px] text-muted-foreground transition hover:text-foreground"
              >
                {baby.name} · {calcAgeText(baby.birthDate)}
                <ChevronDown className="h-3 w-3" />
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="text-[23px] font-extrabold leading-none tracking-tight">
                  {formatDateLabel(selectedDate)}
                </h1>
                <span className="text-[13px] font-semibold text-muted-foreground">
                  {getWeekdayLabel(selectedDate)}
                </span>
                {isToday ? (
                  <span className="rounded-full bg-[#fce3d6] px-2 py-0.5 text-[10px] font-bold text-primary-dark">
                    今天
                  </span>
                ) : (
                  <>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                      历史记录
                    </span>
                    <button
                      type="button"
                      onClick={() => goDate(today)}
                      className="text-[11px] font-bold text-primary-dark underline-offset-2 hover:underline"
                    >
                      回到今天
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setDialog({ kind: "calendar" })}
                  className="hidden items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-[#7d6859] shadow-sm transition hover:bg-muted/40 wide:inline-flex"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  日历
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDialog({ kind: "calendar" })}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] border border-border bg-card text-foreground shadow-sm transition active:scale-95 wide:hidden"
              aria-label="日历"
            >
              <CalendarDays className="h-5 w-5" />
            </button>

            <div className="hidden items-center gap-2.5 wide:flex">
              <AddButtons variant="desktop" onAdd={(kind) => setDialog({ kind })} />
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2.5 wide:hidden">
            <AddButtons variant="mobile" onAdd={(kind) => setDialog({ kind })} />
          </div>

          {data.ongoing && (
            <div className="mt-2.5 wide:hidden">
              <OngoingCard
                startAt={data.ongoing.startAt}
                direction={data.ongoing.direction}
                onWake={handleWake}
              />
            </div>
          )}

          <div className="mt-2.5 wide:hidden">
            <Tabs value={tab} onValueChange={changeTab}>
              <TabsList>
                <TabsTrigger value="feeding">
                  喂养
                  <span className="text-[10px] font-bold tabular-nums opacity-70">{data.feeding.length}</span>
                </TabsTrigger>
                <TabsTrigger value="diaper" className="data-[state=active]:text-amber-ink">
                  尿布
                  <span className="text-[10px] font-bold tabular-nums opacity-70">{data.diaper.length}</span>
                </TabsTrigger>
                <TabsTrigger value="sleep" className="data-[state=active]:text-lilac-ink">
                  睡眠
                  <span className="text-[10px] font-bold tabular-nums opacity-70">{sleepCount}</span>
                  {data.ongoing && <span className="h-1.5 w-1.5 rounded-full bg-lilac-deep" />}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="feeding">
                <div className="flex flex-col gap-2">{feedingList}</div>
              </TabsContent>
              <TabsContent value="diaper">
                <div className="flex flex-col gap-2">{diaperList}</div>
              </TabsContent>
              <TabsContent value="sleep">
                <div className="flex flex-col gap-2">{sleepList}</div>
              </TabsContent>
            </Tabs>
          </div>
        </header>

        {/* 大屏三列 */}
        <div className="mt-4 hidden wide:grid wide:grid-cols-3 wide:gap-4">
          <section className="flex min-h-[468px] flex-col rounded-[22px] border border-border bg-white/60 p-3.5">
            <div className="flex items-center justify-between px-0.5 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[10px] bg-[#fdece5] text-primary-dark">
                  <Milk className="h-[17px] w-[17px]" />
                </span>
                喂养
              </div>
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                {data.feeding.length} 次 · {feedingTotal} ml
              </span>
            </div>
            <div className="flex flex-col gap-2">{feedingList}</div>
          </section>

          <section className="flex min-h-[468px] flex-col rounded-[22px] border border-border bg-white/60 p-3.5">
            <div className="flex items-center justify-between px-0.5 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[10px] bg-[#fff4d9] text-[#b4812c]">
                  <Droplet className="h-[17px] w-[17px]" />
                </span>
                尿布
              </div>
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                {data.diaper.length} 次
              </span>
            </div>
            <div className="flex flex-col gap-2">{diaperList}</div>
          </section>

          <section className="flex min-h-[468px] flex-col rounded-[22px] border border-border bg-white/60 p-3.5">
            <div className="flex items-center justify-between px-0.5 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[10px] bg-lilac-soft text-[#7b67a3]">
                  <Moon className="h-[17px] w-[17px]" />
                </span>
                睡眠
              </div>
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                {sleepCount} 次 · 已睡 {formatDurationCompact(sleepMinutes)}
              </span>
            </div>
            {data.ongoing && (
              <div className="mb-2">
                <OngoingCard
                  startAt={data.ongoing.startAt}
                  direction={data.ongoing.direction}
                  onWake={handleWake}
                />
              </div>
            )}
            <div className="flex flex-col gap-2">{sleepList}</div>
          </section>
        </div>

        {/* 底部身体数据栏：小屏固定 / 大屏通栏 */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-8px_24px_rgba(75,58,49,0.07)] backdrop-blur wide:static wide:mt-4 wide:rounded-[18px] wide:border wide:px-5 wide:py-3 wide:shadow-[0_4px_14px_rgba(75,58,49,0.04)]">
          <button
            type="button"
            onClick={() => setDialog({ kind: "body" })}
            className="mx-auto flex w-full max-w-[1200px] flex-col text-left wide:flex-row wide:items-center wide:gap-8"
          >
            <div className="flex items-center justify-between wide:min-w-[130px] wide:flex-col wide:items-start wide:justify-center wide:gap-1">
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] font-extrabold tracking-wide">身体数据</span>
                <span className="text-[10px] text-muted-foreground">
                  {latestBody ? `更新于 ${formatShortDate(latestBody.measuredDate)}` : "点击添加"}
                </span>
              </div>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground wide:hidden" />
            </div>
            <div className="mt-1.5 grid flex-1 grid-cols-3 divide-x divide-border wide:mt-0 wide:flex wide:items-center wide:gap-8 wide:divide-x-0">
              {[
                { label: "体重", value: latestBody?.weightKg, unit: "kg" },
                { label: "身高", value: latestBody?.heightCm, unit: "cm" },
                { label: "头围", value: latestBody?.headCm, unit: "cm" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center wide:flex-row wide:items-baseline wide:gap-1.5"
                >
                  <span className="text-[10px] text-muted-foreground">{item.label}</span>
                  <span className="mt-0.5 text-base font-extrabold tabular-nums wide:mt-0">
                    {item.value != null ? Number(item.value.toFixed(1)) : "--"}
                    <span className="ml-0.5 text-[10px] font-semibold text-muted-foreground">{item.unit}</span>
                  </span>
                </div>
              ))}
            </div>
            <Pencil className="hidden h-4 w-4 text-muted-foreground wide:block" />
          </button>
        </div>
      </div>

      {dialog?.kind === "feeding" && (
        <FeedingDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          babyId={baby.id}
          selectedDate={selectedDate}
          record={dialog.record}
          defaults={data.defaults.feeding}
        />
      )}
      {dialog?.kind === "diaper" && (
        <DiaperDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          babyId={baby.id}
          selectedDate={selectedDate}
          record={dialog.record}
          defaults={data.defaults.diaper}
        />
      )}
      {dialog?.kind === "sleep" && (
        <SleepDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          babyId={baby.id}
          selectedDate={selectedDate}
          record={dialog.record}
          defaults={data.defaults.sleep}
        />
      )}
      {dialog?.kind === "body" && (
        <BodyDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          babyId={baby.id}
          bodyRecords={data.bodyRecords}
          today={today}
        />
      )}
      {dialog?.kind === "calendar" && (
        <CalendarDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          babyId={baby.id}
          selectedDate={selectedDate}
          today={today}
          markedDates={data.markedDates}
          onSelect={goDate}
        />
      )}
      {dialog?.kind === "family" && (
        <FamilyDialog
          open
          onOpenChange={(o) => { if (!o) setDialog(null); }}
          ctx={ctx}
        />
      )}
    </main>
  );
}
