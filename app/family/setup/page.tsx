import { signOut } from "@/app/auth/actions";
import { FamilyAllowlistForm } from "@/components/family-allowlist-form";
import { FamilyDeleteForm } from "@/components/family-delete-form";
import { FamilyInviteForm } from "@/components/family-invite-form";
import { FamilyJoinForm } from "@/components/family-join-form";
import { FamilySetupForm } from "@/components/family-setup-form";
import { PageState } from "@/components/page-state";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchCurrentUserActiveInvites, fetchCurrentUserFamilies, fetchCurrentUserOwnedFamilies } from "@/lib/data/families";
import { getCurrentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";
const roleLabels = { owner: "대표", admin: "관리자", member: "구성원" };

export default async function FamilySetupPage() {
  const [{ data: authData }, families, ownedFamilies, activeInvites] = await Promise.all([
    getCurrentUser(), fetchCurrentUserFamilies(), fetchCurrentUserOwnedFamilies(), fetchCurrentUserActiveInvites()
  ]);
  return (
    <section className="flex flex-col gap-6 pt-6">
      <header><h1 className="text-2xl font-bold tracking-tight">가족 및 계정</h1></header>
      {!authData.user ? <PageState title="로그인이 필요해요" description="로그인하고 함께 사용할 가족을 연결해보세요." action={{ href: "/auth", label: "로그인" }} /> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
            <p className="break-all text-sm text-muted-foreground">{authData.user.email}</p>
            <form action={signOut}><SubmitButton idleLabel="로그아웃" pendingLabel="로그아웃 중..." variant="outline" /></form>
          </div>
          <div className="grid items-start gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-5">
              {families.length > 0 ? (
                <Card>
                  <CardHeader><CardTitle>우리 가족</CardTitle></CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-3">
                      {families.map((family) => <li key={family.id} className="flex items-center justify-between gap-3"><span className="font-medium">{family.name}</span><Badge variant="secondary">{roleLabels[family.role]}</Badge></li>)}
                    </ul>
                  </CardContent>
                </Card>
              ) : <FamilySetupForm />}
              {ownedFamilies.length > 0 && <FamilyInviteForm ownedFamilies={ownedFamilies} />}
              <FamilyAllowlistForm ownedFamilies={ownedFamilies} />
            </div>
            <div className="flex flex-col gap-5">
              <FamilyJoinForm />
              {activeInvites.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>사용 가능한 초대 코드</CardTitle><CardDescription>함께 사용할 가족에게 코드를 보내주세요.</CardDescription></CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-4">
                      {activeInvites.map((invite) => (
                        <li key={invite.id} className="flex flex-col gap-1.5">
                          <p className="text-sm font-medium">{invite.familyName}</p>
                          <p className="select-all font-mono text-xl font-semibold tracking-widest">{invite.inviteCode}</p>
                          <p className="text-xs text-subtle tabular-nums">{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" }).format(new Date(invite.expiresAt))}까지</p>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
              <FamilyDeleteForm ownedFamilies={ownedFamilies} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
