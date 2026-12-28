import { parseDateOnly, toDateInputValue } from "@/lib/date";
import type { Gifticon } from "@/lib/types";

export function buildExpiryCalendar(gifticons: Gifticon[], todayKey: string, month?: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  const validMonth = match && Number(match[1]) >= 2000 && Number(match[1]) <= 2100 && Number(match[2]) >= 1 && Number(match[2]) <= 12;
  const reference = parseDateOnly(`${validMonth ? month : todayKey.slice(0, 7)}-01`);
  const year = reference.getFullYear();
  const monthIndex = reference.getMonth();
  const byDate = new Map<string, Gifticon[]>();
  for (const item of gifticons) {
    if (item.status !== "available") continue;
    const list = byDate.get(item.expiresAt) ?? [];
    list.push(item);
    byDate.set(item.expiresAt, list);
  }
  const days = Array.from({ length: new Date(year, monthIndex + 1, 0).getDate() }, (_, index) => {
    const day = index + 1;
    const key = toDateInputValue(new Date(year, monthIndex, day));
    return { key, day, items: byDate.get(key) ?? [] };
  });
  return {
    days,
    firstWeekday: reference.getDay(),
    monthKey: toDateInputValue(reference).slice(0, 7),
    monthLabel: `${year}년 ${monthIndex + 1}월`,
    previousMonth: toDateInputValue(new Date(year, monthIndex - 1, 1)).slice(0, 7),
    nextMonth: toDateInputValue(new Date(year, monthIndex + 1, 1)).slice(0, 7)
  };
}

export type ExpiryCalendarMonth = ReturnType<typeof buildExpiryCalendar>;
