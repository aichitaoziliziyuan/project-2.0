import { z } from "zod";
import {
  DIAPER_AMOUNTS,
  DIAPER_COLORS,
  DIAPER_KINDS,
  FEEDING_TYPES,
  GENDERS,
  SLEEP_DIRECTIONS,
} from "./constants";

export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式不正确");
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "时间格式不正确");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "请输入昵称").max(30, "昵称最多 30 个字"),
  email: z.string().trim().email("请输入正确的邮箱").max(100),
  password: z.string().min(6, "密码至少 6 位").max(72, "密码最多 72 位"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("请输入正确的邮箱"),
  password: z.string().min(1, "请输入密码"),
});

export const createFamilySchema = z.object({
  familyName: z.string().trim().min(1, "请输入家庭名称").max(30, "家庭名称最多 30 个字"),
  babyName: z.string().trim().min(1, "请输入宝宝昵称").max(30, "宝宝昵称最多 30 个字"),
  birthDate: dateKeySchema,
  gender: z.enum(GENDERS).optional().nullable(),
});

export const joinFamilySchema = z.object({
  inviteCode: z.string().trim().min(6, "请输入邀请码").max(12, "邀请码格式不正确"),
});

export const createBabySchema = z.object({
  name: z.string().trim().min(1, "请输入宝宝昵称").max(30, "宝宝昵称最多 30 个字"),
  birthDate: dateKeySchema,
  gender: z.enum(GENDERS).optional().nullable(),
});

export const feedingInputSchema = z.object({
  id: z.string().optional(),
  babyId: z.string().min(1),
  date: dateKeySchema,
  time: timeSchema,
  type: z.enum(FEEDING_TYPES),
  amountMl: z.number({ message: "请输入奶量" }).int("奶量需为整数").min(1, "奶量需大于 0").max(2000, "奶量过大"),
});

export const diaperInputSchema = z.object({
  id: z.string().optional(),
  babyId: z.string().min(1),
  date: dateKeySchema,
  time: timeSchema,
  kind: z.enum(DIAPER_KINDS),
  color: z.enum(DIAPER_COLORS).nullable().optional(),
  amount: z.enum(DIAPER_AMOUNTS),
});

export const sleepInputSchema = z
  .object({
    id: z.string().optional(),
    babyId: z.string().min(1),
    startDate: dateKeySchema,
    startTime: timeSchema,
    endDate: dateKeySchema.nullable().optional(),
    endTime: timeSchema.nullable().optional(),
    direction: z.enum(SLEEP_DIRECTIONS),
  })
  .refine(
    (v) => {
      if (!v.endTime) return true;
      if (!v.endDate) return false;
      const start = new Date(`${v.startDate}T${v.startTime}:00+08:00`);
      const end = new Date(`${v.endDate}T${v.endTime}:00+08:00`);
      return end.getTime() > start.getTime();
    },
    { message: "醒来时间需晚于入睡时间", path: ["endTime"] }
  );

export const bodyInputSchema = z
  .object({
    babyId: z.string().min(1),
    measuredDate: dateKeySchema,
    weightKg: z.number().min(0.1, "体重需大于 0").max(200, "体重过大").nullable().optional(),
    heightCm: z.number().min(1, "身高需大于 0").max(250, "身高过大").nullable().optional(),
    headCm: z.number().min(1, "头围需大于 0").max(100, "头围过大").nullable().optional(),
  })
  .refine((v) => v.weightKg != null || v.heightCm != null || v.headCm != null, {
    message: "请至少填写一项身体数据",
    path: ["weightKg"],
  });

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "输入内容不正确";
}
