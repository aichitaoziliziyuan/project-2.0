export const FEEDING_TYPES = ["BREAST", "FORMULA", "WATER"] as const;
export type FeedingType = (typeof FEEDING_TYPES)[number];
export const FEEDING_LABELS: Record<FeedingType, string> = {
  BREAST: "母乳",
  FORMULA: "配方奶",
  WATER: "水",
};
export const FEEDING_AMOUNT_PRESETS = [30, 60, 90, 120, 150];

export const DIAPER_KINDS = ["PEE", "POO", "MIXED"] as const;
export type DiaperKind = (typeof DIAPER_KINDS)[number];
export const DIAPER_KIND_LABELS: Record<DiaperKind, string> = {
  PEE: "小便",
  POO: "大便",
  MIXED: "都有",
};

export const DIAPER_COLORS = ["YELLOW", "GREEN", "BROWN", "BLACK", "RED", "WHITE"] as const;
export type DiaperColor = (typeof DIAPER_COLORS)[number];
export const DIAPER_COLOR_LABELS: Record<DiaperColor, string> = {
  YELLOW: "黄",
  GREEN: "绿",
  BROWN: "棕",
  BLACK: "黑",
  RED: "红",
  WHITE: "白",
};
export const DIAPER_COLOR_HEX: Record<DiaperColor, string> = {
  YELLOW: "#f2c94c",
  GREEN: "#7fa86b",
  BROWN: "#9b6b43",
  BLACK: "#4a403a",
  RED: "#d9534f",
  WHITE: "#fbf7f0",
};

export const DIAPER_AMOUNTS = ["LITTLE", "MEDIUM", "MUCH"] as const;
export type DiaperAmount = (typeof DIAPER_AMOUNTS)[number];
export const DIAPER_AMOUNT_LABELS: Record<DiaperAmount, string> = {
  LITTLE: "少",
  MEDIUM: "中",
  MUCH: "多",
};

export const SLEEP_DIRECTIONS = ["LEFT", "RIGHT", "BACK"] as const;
export type SleepDirection = (typeof SLEEP_DIRECTIONS)[number];
export const SLEEP_DIRECTION_LABELS: Record<SleepDirection, string> = {
  LEFT: "左",
  RIGHT: "右",
  BACK: "平",
};
export const SLEEP_DIRECTION_FULL: Record<SleepDirection, string> = {
  LEFT: "左侧卧",
  RIGHT: "右侧卧",
  BACK: "仰卧",
};

export const GENDERS = ["MALE", "FEMALE"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = {
  MALE: "男宝",
  FEMALE: "女宝",
};

export type RecordKind = "feeding" | "diaper" | "sleep";
