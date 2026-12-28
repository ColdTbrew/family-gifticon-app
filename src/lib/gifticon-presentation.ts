import { daysUntil, parseDateOnly } from "@/lib/date";
import type { Gifticon } from "@/lib/types";

export type GifticonSort = "expiry" | "newest";

export function gifticonBadge(item: Gifticon, today: string) {
  if (item.status === "used") return { label: "사용 완료", variant: "used" as const };
  const days = daysUntil(item.expiresAt, parseDateOnly(today));
  return {
    label: item.status === "expired" || days < 0 ? "만료" : days === 0 ? "D-Day" : `D-${days}`,
    variant: item.status === "expired" || days <= 3 ? "urgency" as const : "countdown" as const
  };
}

export function shortDate(value: string) {
  const date = parseDateOnly(value.slice(0, 10));
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

export function filterGifticons(items: Gifticon[], member: string | null, query: string, sort: GifticonSort) {
  const term = query.trim().toLocaleLowerCase("ko-KR");
  return items
    .filter((item) => !member || item.registrantName === member)
    .filter((item) => !term || `${item.brand} ${item.title}`.toLocaleLowerCase("ko-KR").includes(term))
    .sort((a, b) => {
      if (sort === "newest") {
        const aTime = Date.parse(a.createdAt ?? "") || 0;
        const bTime = Date.parse(b.createdAt ?? "") || 0;
        if (aTime !== bTime) return bTime - aTime;
      }
      return a.expiresAt.localeCompare(b.expiresAt);
    });
}
