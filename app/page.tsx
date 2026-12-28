import { redirect } from "next/navigation";
import { GifticonHome } from "@/components/gifticon-home";
import { PageState } from "@/components/page-state";
import { fetchCurrentUserGifticons } from "@/lib/data/gifticons";
import { koreanToday } from "@/lib/date";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams?: Promise<{ code?: string | string[]; next?: string | string[]; search?: string }>;
};

function toSingleParam(value: string | string[] | undefined): string | null {
  return Array.isArray(value) ? value[0] : value ?? null;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : undefined;
  const oauthCode = toSingleParam(params?.code);
  const next = toSingleParam(params?.next);
  if (oauthCode) {
    const callbackUrl = new URL("http://localhost/auth/callback");
    callbackUrl.searchParams.set("code", oauthCode);
    if (next) callbackUrl.searchParams.set("next", next);
    redirect(`${callbackUrl.pathname}${callbackUrl.search}`);
  }

  const { gifticons, isAuthenticated, errorMessage } = await fetchCurrentUserGifticons();
  if (errorMessage || !isAuthenticated) {
    return (
      <div className="py-10">
        <PageState variant={errorMessage ? "error" : "default"}
          title={errorMessage ? "기프티콘을 불러오지 못했어요" : "가족의 기프티콘을 한곳에"}
          description={errorMessage ?? "로그인하고 가족과 기프티콘을 함께 관리해보세요."}
          action={errorMessage ? undefined : { href: "/auth", label: "로그인" }} />
      </div>
    );
  }
  return <GifticonHome gifticons={gifticons} today={koreanToday()} />;
}
