"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { GifticonGrid } from "@/components/gifticon-grid";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { buildExpiryCalendar } from "@/lib/calendar";
import { gifticonBadge } from "@/lib/gifticon-presentation";
import type { Gifticon } from "@/lib/types";
import { cn } from "@/lib/utils";

type ExpiryCalendarProps = {
  gifticons: Gifticon[];
  today: string;
  month?: string;
  readOnly?: boolean;
};

export function ExpiryCalendar({ gifticons, today, month, readOnly = false }: ExpiryCalendarProps) {
  const calendar = buildExpiryCalendar(gifticons, today, month);
  return <CalendarMonth key={calendar.monthKey} calendar={calendar} today={today} readOnly={readOnly} />;
}

function CalendarMonth({ calendar, today, readOnly }: { calendar: ReturnType<typeof buildExpiryCalendar>; today: string; readOnly: boolean }) {
  const { days, firstWeekday, monthLabel } = calendar;
  const [selectedKey, setSelectedKey] = useState(days.find((day) => day.items.length)?.key ?? days.find((day) => day.key === today)?.key ?? days[0]?.key);
  const selectedDay = days.find((day) => day.key === selectedKey);
  const href = (month: string) => readOnly ? `/dev/preview?view=calendar&month=${month}` : `/calendar?month=${month}`;
  const trailingDays = (7 - (firstWeekday + days.length) % 7) % 7;

  return (
    <div className="flex flex-col gap-7">
      <div className="overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-base font-semibold tabular-nums">{monthLabel}</h2>
          <div className="flex gap-1">
            <Link href={href(calendar.previousMonth)} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="이전 달"><ChevronLeftIcon /></Link>
            <Link href={href(calendar.nextMonth)} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="다음 달"><ChevronRightIcon /></Link>
          </div>
        </div>
        <div className="grid grid-cols-7 border-t" aria-hidden="true">
          {["일", "월", "화", "수", "목", "금", "토"].map((label) => <span key={label} className="py-2 text-center text-xs text-muted-foreground">{label}</span>)}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: firstWeekday }, (_, index) => <div key={`before-${index}`} className="min-h-16 border-t" aria-hidden="true" />)}
          {days.map((day) => {
            const selected = day.key === selectedKey;
            const urgent = day.items.some((item) => gifticonBadge(item, today).variant === "urgency");
            return (
              <button key={day.key} type="button" onClick={() => setSelectedKey(day.key)} aria-pressed={selected}
                aria-current={day.key === today ? "date" : undefined}
                aria-label={`${monthLabel} ${day.day}일, 만료 기프티콘 ${day.items.length}개${urgent ? ", 만료 임박" : ""}`}
                className={cn("flex min-h-16 flex-col items-center gap-1.5 border-t py-2 text-sm tabular-nums hover:bg-muted md:min-h-20", selected && "bg-muted")}>
                <span className={cn("flex size-7 items-center justify-center rounded-full", selected && "bg-primary font-semibold text-white", !selected && day.key === today && "border border-primary font-semibold")}>{day.day}</span>
                {day.items.length > 0 && <span className={cn("size-1.5 rounded-full bg-primary", urgent && "bg-urgency")} aria-hidden="true" />}
              </button>
            );
          })}
          {Array.from({ length: trailingDays }, (_, index) => <div key={`after-${index}`} className="min-h-16 border-t" aria-hidden="true" />)}
        </div>
      </div>
      <section aria-live="polite" aria-label="선택한 날짜의 기프티콘">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-base font-semibold">{selectedDay ? `${Number(selectedDay.key.slice(5, 7))}월 ${selectedDay.day}일` : "기프티콘"}</h2>
          <span className="text-sm text-subtle tabular-nums">{selectedDay?.items.length ?? 0}개</span>
        </div>
        {selectedDay?.items.length ? <GifticonGrid gifticons={selectedDay.items} today={today} readOnly={readOnly} /> : (
          <Empty className="min-h-40">
            <EmptyHeader><EmptyTitle>만료되는 기프티콘이 없어요</EmptyTitle><EmptyDescription>표시가 있는 날짜를 눌러 확인해보세요.</EmptyDescription></EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  );
}
