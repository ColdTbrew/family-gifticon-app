import { createFileRoute, notFound } from "@tanstack/react-router";
import { ExpiryCalendar } from "@/components/expiry-calendar";
import { GifticonHome } from "@/components/gifticon-home";
import { GifticonUploadForm } from "@/components/gifticon-upload-form";
import type { Gifticon } from "@/lib/types";

type PreviewSearch = {
  view?: string;
  month?: string;
  search?: string;
};

const today = "2026-12-28";
const samples = [
  { brand: "스타벅스", title: "아이스 카페 아메리카노 T", days: 2, name: "엄마", image: "starbucks.jpg" },
  { brand: "배스킨라빈스", title: "파인트 아이스크림", days: 7, name: "아빠", image: "baskin_crop.jpg" },
  { brand: "교촌치킨", title: "허니콤보 웨지감자 세트", days: 14, name: "승혁", image: "kyochon.jpg" },
  { brand: "올리브영", title: "기프트카드 3만원권", days: 24, name: "원영", image: "oliveyoung.jpg" },
  { brand: "투썸플레이스", title: "떠먹는 티라미수", days: 31, name: "엄마", image: "twosome.jpg" },
  { brand: "맘스터치", title: "싸이버거 세트", days: 45, name: "승혁", image: "moms.jpg" }
];
const gifticons: Gifticon[] = samples.map((sample, index) => ({
  id: `preview-${index}`,
  title: sample.title,
  brand: sample.brand,
  barcode: `1234 5678 ${String(index + 1).padStart(4, "0")}`,
  expiresAt: new Date(Date.UTC(2026, 11, 28 + sample.days)).toISOString().slice(0, 10),
  status: "available",
  imageUrl: `/preview/${sample.image}`,
  usedAt: null,
  registrantName: sample.name,
  createdBy: `preview-${sample.name}`,
  createdAt: `2026-12-${String(15 + index).padStart(2, "0")}T03:00:00Z`,
  memo: index === 0 ? "가족 누구나 사용해도 좋아요." : null
}));
gifticons.push(
  { ...gifticons[0], id: "preview-used-coffee", title: "카페 라떼 T", status: "used", usedAt: "2026-12-26T05:30:00Z", memo: null },
  { ...gifticons[1], id: "preview-used-icecream", title: "싱글레귤러 아이스크림", status: "used", imageUrl: null, usedAt: "2026-12-24T09:00:00Z", barcode: "" }
);


export const Route = createFileRoute("/dev/preview")({
  validateSearch: (search: Record<string, unknown>): PreviewSearch => ({
    view: typeof search.view === "string" ? search.view : undefined,
    month: typeof search.month === "string" ? search.month : undefined,
    search: typeof search.search === "string" ? search.search : undefined
  }),
  beforeLoad: () => {
    const allowed =
      import.meta.env.DEV ||
      (typeof process !== "undefined" && process.env.ALLOW_DEV_PREVIEW === "1");
    if (!allowed) {
      throw notFound();
    }
  },
  component: DevPreviewPage
});

function DevPreviewPage() {
  const { view, month } = Route.useSearch();

  if (view === "calendar") {
    return (
      <section className="flex flex-col gap-5 pt-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight">캘린더</h1>
          <p className="text-sm text-muted-foreground">가족 기프티콘의 만료일을 확인해보세요.</p>
        </header>
        <ExpiryCalendar gifticons={gifticons} today={today} month={month} readOnly />
      </section>
    );
  }

  if (view === "new") {
    return (
      <section className="mx-auto flex max-w-xl flex-col gap-6 pt-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight">기프티콘 등록</h1>
          <p className="text-sm text-muted-foreground">이미지와 만료일을 저장하고 가족과 공유해요.</p>
        </header>
        <GifticonUploadForm
          families={[{ id: "preview-family", name: "우리 가족", role: "owner" }]}
          readOnly
        />
      </section>
    );
  }

  return <GifticonHome gifticons={gifticons} today={today} readOnly />;
}
