import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { GifticonGrid } from "@/components/gifticon-grid";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { buildExpiryCalendar, type ExpiryCalendarMonth } from "@/lib/calendar";
import { gifticonBadge } from "@/lib/gifticon-presentation";
import type { Gifticon } from "@/lib/types";
import { cn } from "@/lib/utils";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

function MonthGrid({
  calendar,
  today,
  selectedKey,
  onSelect
}: {
  calendar: ExpiryCalendarMonth;
  today: string;
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const { monthLabel } = calendar;
  const trailingDays = (7 - ((calendar.firstWeekday + calendar.days.length) % 7)) % 7;

  return (
    <div className="overflow-hidden rounded-xl border bg-white">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <h3 className="text-sm font-semibold tabular-nums">{monthLabel}</h3>
        <span className="text-xs text-subtle tabular-nums">
          만료 {calendar.days.reduce((sum, d) => sum + d.items.length, 0)}건
        </span>
      </div>
      <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
        {weekdays.map((weekday) => (
          <div key={weekday} className="py-2">
            {weekday}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: calendar.firstWeekday }, (_, index) => (
          <div
            key={`before-${index}`}
            className="min-h-14 border-t md:min-h-16"
            aria-hidden="true"
          />
        ))}
        {calendar.days.map((day) => {
          const urgent = day.items.some((item) => gifticonBadge(item, today).variant === "urgency");
          const selected = day.key === selectedKey;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => onSelect(day.key)}
              aria-pressed={selected}
              aria-current={day.key === today ? "date" : undefined}
              aria-label={`${monthLabel} ${day.day}일, 만료 기프티콘 ${day.items.length}개${urgent ? ", 만료 임박" : ""}`}
              className={cn(
                "flex min-h-14 flex-col items-center gap-1 border-t py-1.5 text-sm tabular-nums hover:bg-muted md:min-h-16 md:py-2",
                selected && "bg-muted"
              )}
            >
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full",
                  selected && "bg-primary font-semibold text-white",
                  !selected && day.key === today && "border border-primary font-semibold"
                )}
              >
                {day.day}
              </span>
              {day.items.length > 0 && (
                <span
                  className={cn(
                    "size-1.5 rounded-full bg-primary",
                    urgent && "bg-urgency"
                  )}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
        {Array.from({ length: trailingDays }, (_, index) => (
          <div
            key={`after-${index}`}
            className="min-h-14 border-t md:min-h-16"
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

export function ExpiryCalendar({
  gifticons,
  month,
  today,
  readOnly = false
}: {
  gifticons: Gifticon[];
  month?: string;
  today: string;
  readOnly?: boolean;
}) {
  const firstMonth = useMemo(
    () => buildExpiryCalendar(gifticons, today, month),
    [gifticons, today, month]
  );
  const secondMonth = useMemo(
    () => buildExpiryCalendar(gifticons, today, firstMonth.nextMonth),
    [gifticons, today, firstMonth.nextMonth]
  );

  const allDays = useMemo(
    () => [...firstMonth.days, ...secondMonth.days],
    [firstMonth.days, secondMonth.days]
  );

  const defaultDayKey = useMemo(() => {
    const todayDay = allDays.find((d) => d.key === today);
    if (todayDay && todayDay.items.length > 0) return todayDay.key;
    const firstWithItems = allDays.find((d) => d.items.length > 0);
    if (firstWithItems) return firstWithItems.key;
    if (todayDay) return todayDay.key;
    return firstMonth.days[0]?.key ?? "";
  }, [allDays, today, firstMonth.days]);

  const [selectedKey, setSelectedKey] = useState(defaultDayKey);

  useEffect(() => {
    if (!allDays.some((d) => d.key === selectedKey)) {
      setSelectedKey(defaultDayKey);
    }
  }, [allDays, selectedKey, defaultDayKey]);

  const selectedDay = allDays.find((day) => day.key === selectedKey) ?? firstMonth.days[0];
  const firstYear = firstMonth.monthKey.slice(0, 4);
  const secondYear = secondMonth.monthKey.slice(0, 4);
  const secondMonthNum = Number(secondMonth.monthKey.slice(5, 7));
  const rangeLabel =
    firstYear === secondYear
      ? `${firstMonth.monthLabel} – ${secondMonthNum}월`
      : `${firstMonth.monthLabel} – ${secondMonth.monthLabel}`;

  const monthLinkProps = (target: string) =>
    readOnly
      ? { to: "/dev/preview" as const, search: { view: "calendar", month: target } }
      : { to: "/calendar" as const, search: { month: target } };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tabular-nums">{rangeLabel}</h2>
        <div className="flex items-center gap-1">
          <Link
            {...monthLinkProps(firstMonth.previousMonth)}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="이전 달"
          >
            <ChevronLeftIcon className="size-4" />
          </Link>
          <Link
            {...monthLinkProps(firstMonth.nextMonth)}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="다음 달"
          >
            <ChevronRightIcon className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <MonthGrid
          calendar={firstMonth}
          today={today}
          selectedKey={selectedKey}
          onSelect={setSelectedKey}
        />
        <MonthGrid
          calendar={secondMonth}
          today={today}
          selectedKey={selectedKey}
          onSelect={setSelectedKey}
        />
      </div>

      <section aria-live="polite" aria-label="선택한 날짜의 기프티콘">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-base font-semibold">
            {selectedDay
              ? `${Number(selectedDay.key.slice(5, 7))}월 ${selectedDay.day}일`
              : "기프티콘"}
          </h2>
          <span className="text-sm text-subtle tabular-nums">
            {selectedDay?.items.length ?? 0}개
          </span>
        </div>
        {selectedDay?.items.length ? (
          <GifticonGrid gifticons={selectedDay.items} today={today} readOnly={readOnly} />
        ) : (
          <Empty className="min-h-40">
            <EmptyHeader>
              <EmptyTitle>만료되는 기프티콘이 없어요</EmptyTitle>
              <EmptyDescription>표시가 있는 날짜를 눌러 확인해보세요.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  );
}
