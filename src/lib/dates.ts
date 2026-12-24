const TZ = "Asia/Shanghai";
const OFFSET = "+08:00";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function getShanghaiParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

export function toDateKey(date: Date): string {
  const p = getShanghaiParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function addDaysKey(key: string, delta: number): string {
  const { year, month, day } = parseDateKey(key);
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function dayRange(key: string) {
  const start = new Date(`${key}T00:00:00${OFFSET}`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export function monthRange(year: number, month: number) {
  const startKey = `${year}-${pad(month)}-01`;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const endKey = `${nextYear}-${pad(nextMonth)}-01`;
  return {
    start: new Date(`${startKey}T00:00:00${OFFSET}`),
    end: new Date(`${endKey}T00:00:00${OFFSET}`),
    startKey,
    endKey,
  };
}

export function combineDateTime(dateKey: string, time: string): Date {
  return new Date(`${dateKey}T${time}:00${OFFSET}`);
}

export function getTimeStr(date: Date): string {
  const p = getShanghaiParts(date);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return getTimeStr(d);
}

export function formatDateLabel(key: string): string {
  const { month, day } = parseDateKey(key);
  return `${month}月${day}日`;
}

export function formatShortDate(key: string): string {
  const { month, day } = parseDateKey(key);
  return `${month}/${day}`;
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function getWeekdayLabel(key: string): string {
  const { year, month, day } = parseDateKey(key);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return WEEKDAYS[dt.getUTCDay()];
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return `${h} 小时 ${m} 分`;
  if (h > 0) return `${h} 小时`;
  return `${m} 分钟`;
}

export function formatDurationCompact(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return `${h}h${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function calcAgeText(birthDate: Date | string): string {
  const birth = typeof birthDate === "string" ? new Date(birthDate) : birthDate;
  const today = todayKey();
  const t = parseDateKey(today);
  const b = getShanghaiParts(birth);
  let years = t.year - b.year;
  let months = t.month - b.month;
  let days = t.day - b.day;
  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(Date.UTC(t.year, t.month - 1, 0)).getUTCDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years > 0) return `${years}岁${months}个月`;
  if (months > 0) return `${months}个月${days}天`;
  return `${Math.max(0, days)}天`;
}

export function calendarCells(year: number, month: number): string[] {
  const firstKey = `${year}-${pad(month)}-01`;
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const startKey = addDaysKey(firstKey, -firstWeekday);
  return Array.from({ length: 42 }, (_, i) => addDaysKey(startKey, i));
}

export function shiftMonth(year: number, month: number, delta: number) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

export function nowTimeStr(): string {
  const p = getShanghaiParts();
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function defaultDateTimeForSelectedDate(selectedDate: string, today: string) {
  return {
    date: selectedDate === today ? today : selectedDate,
    time: nowTimeStr(),
  };
}
