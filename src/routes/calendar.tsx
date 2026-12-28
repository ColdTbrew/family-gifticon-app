import { createFileRoute } from "@tanstack/react-router";
import { ExpiryCalendar } from "@/components/expiry-calendar";
import { PageState } from "@/components/page-state";
import { getGifticonsFn } from "@/server/gifticons";

type CalendarSearch = {
  month?: string;
};

export const Route = createFileRoute("/calendar")({
  validateSearch: (search: Record<string, unknown>): CalendarSearch => ({
    month: typeof search.month === "string" ? search.month : undefined
  }),
  loader: () => getGifticonsFn(),
  component: CalendarPage
});

function CalendarPage() {
  const { month } = Route.useSearch();
  const { gifticons, isAuthenticated, errorMessage, today } = Route.useLoaderData();

  return (
    <section className="flex flex-col gap-5 pt-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">캘린더</h1>
        <p className="text-sm text-muted-foreground">가족 기프티콘의 만료일을 확인해보세요.</p>
      </header>
      {errorMessage ? (
        <PageState variant="error" title="캘린더를 불러오지 못했어요" description={errorMessage} />
      ) : !isAuthenticated ? (
        <PageState
          title="로그인이 필요해요"
          description="로그인하면 가족의 만료 일정을 확인할 수 있어요."
          action={{ href: "/auth", label: "로그인" }}
        />
      ) : (
        <ExpiryCalendar gifticons={gifticons} month={month} today={today} />
      )}
    </section>
  );
}
