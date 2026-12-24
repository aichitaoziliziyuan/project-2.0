import { prisma } from "./db";

export async function assertBabyAccess(babyId: string, userId: string) {
  const baby = await prisma.baby.findFirst({
    where: {
      id: babyId,
      family: { members: { some: { userId } } },
    },
  });
  if (!baby) throw new Error("无权访问该宝宝档案");
  return baby;
}

export async function assertFamilyMember(familyId: string, userId: string) {
  const member = await prisma.familyMember.findUnique({
    where: { familyId_userId: { familyId, userId } },
  });
  if (!member) throw new Error("无权访问该家庭");
  return member;
}

export async function assertFamilyOwner(familyId: string, userId: string) {
  const member = await assertFamilyMember(familyId, userId);
  if (member.role !== "OWNER") throw new Error("仅家庭创建者可执行此操作");
  return member;
}
