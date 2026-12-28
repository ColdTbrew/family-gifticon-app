import { GifticonUploadForm } from "@/components/gifticon-upload-form";
import { PageState } from "@/components/page-state";
import { fetchCurrentUserFamilies } from "@/lib/data/families";
import { getCurrentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export default async function NewGifticonPage() {
  const [{ data: authData }, families] = await Promise.all([getCurrentUser(), fetchCurrentUserFamilies()]);
  return (
    <section className="mx-auto flex max-w-xl flex-col gap-6 pt-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">기프티콘 등록</h1>
        <p className="text-sm text-muted-foreground">이미지와 만료일을 저장하고 가족과 공유해요.</p>
      </header>
      {!authData.user ? <PageState title="로그인이 필요해요" description="로그인하고 기프티콘을 등록해보세요." action={{ href: "/auth", label: "로그인" }} />
        : families.length === 0 ? <PageState title="먼저 가족을 연결해주세요" description="가족을 만들거나 받은 초대 코드로 참여할 수 있어요." action={{ href: "/family/setup", label: "가족 연결하기" }} />
        : <GifticonUploadForm families={families} />}
    </section>
  );
}
