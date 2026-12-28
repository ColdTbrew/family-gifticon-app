import { createFileRoute, redirect } from "@tanstack/react-router";
import { GifticonHome } from "@/components/gifticon-home";
import { PageState } from "@/components/page-state";
import { getGifticonsFn } from "@/server/gifticons";

type HomeSearch = {
  code?: string;
  next?: string;
  search?: string;
};

function toOptionalString(value: unknown): string | undefined {
  if (typeof value === "string" && value.length > 0) return value;
  if (Array.isArray(value) && typeof value[0] === "string" && value[0].length > 0) return value[0];
  return undefined;
}

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    code: toOptionalString(search.code),
    next: toOptionalString(search.next),
    search: toOptionalString(search.search)
  }),
  beforeLoad: ({ search }) => {
    if (search.code) {
      const callbackUrl = new URL("http://localhost/auth/callback");
      callbackUrl.searchParams.set("code", search.code);
      if (search.next) callbackUrl.searchParams.set("next", search.next);
      throw redirect({ href: `${callbackUrl.pathname}${callbackUrl.search}` });
    }
  },
  loader: () => getGifticonsFn(),
  component: HomePage
});

function HomePage() {
  const { gifticons, isAuthenticated, errorMessage, today } = Route.useLoaderData();

  if (errorMessage || !isAuthenticated) {
    return (
      <div className="py-10">
        <PageState
          variant={errorMessage ? "error" : "default"}
          title={errorMessage ? "기프티콘을 불러오지 못했어요" : "가족의 기프티콘을 한곳에"}
          description={errorMessage ?? "로그인하고 가족과 기프티콘을 함께 관리해보세요."}
          action={errorMessage ? undefined : { href: "/auth", label: "로그인" }}
        />
      </div>
    );
  }

  return <GifticonHome gifticons={gifticons} today={today} />;
}
