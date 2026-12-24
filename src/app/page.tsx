import { requireAppContext } from "@/lib/auth";
import { todayKey } from "@/lib/dates";
import { getHomeData } from "@/lib/queries";
import HomeClient from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const ctx = await requireAppContext();
  const sp = await searchParams;
  const today = todayKey();
  const selectedDate =
    typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;

  const data = await getHomeData(ctx.baby.id, selectedDate);

  return (
    <HomeClient
      ctx={{
        user: { name: ctx.user.name, email: ctx.user.email },
        family: {
          id: ctx.family.id,
          name: ctx.family.name,
          inviteCode: ctx.family.inviteCode,
          memberCount: ctx.family._count.members,
        },
        babies: ctx.babies.map((b) => ({
          id: b.id,
          name: b.name,
          birthDate: b.birthDate.toISOString(),
          gender: b.gender,
        })),
        baby: {
          id: ctx.baby.id,
          name: ctx.baby.name,
          birthDate: ctx.baby.birthDate.toISOString(),
          gender: ctx.baby.gender,
        },
      }}
      selectedDate={selectedDate}
      today={today}
      data={data}
    />
  );
}
