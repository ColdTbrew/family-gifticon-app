import { ExpiryCalendar } from "@/components/expiry-calendar";
import { PageState } from "@/components/page-state";
import { koreanToday } from "@/lib/date";
import { fetchCurrentUserGifticons } from "@/lib/data/gifticons";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const [{ month }, { gifticons, isAuthenticated, errorMessage }] = await Promise.all([searchParams, fetchCurrentUserGifticons()]);
  return (
    <section className="flex flex-col gap-5 pt-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">캘린더</h1>
        <p className="text-sm text-muted-foreground">가족 기프티콘의 만료일을 확인해보세요.</p>
      </header>
      {errorMessage ? <PageState variant="error" title="캘린더를 불러오지 못했어요" description={errorMessage} />
        : !isAuthenticated ? <PageState title="로그인이 필요해요" description="로그인하면 가족의 만료 일정을 확인할 수 있어요." action={{ href: "/auth", label: "로그인" }} />
        : <ExpiryCalendar gifticons={gifticons} month={month} today={koreanToday()} />}
    </section>
  );
}
