import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { FamilyAllowlistForm } from "@/components/family-allowlist-form";
import { FamilyDeleteForm } from "@/components/family-delete-form";
import { FamilyInviteForm } from "@/components/family-invite-form";
import { FamilyJoinForm } from "@/components/family-join-form";
import { FamilySetupForm } from "@/components/family-setup-form";
import { PageState } from "@/components/page-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signOutFn } from "@/server/auth";
import { getFamilySetupDataFn } from "@/server/families";

const roleLabels = {
  owner: "대표",
  admin: "관리자",
  member: "구성원"
} as const;

export const Route = createFileRoute("/family/setup")({
  loader: () => getFamilySetupDataFn(),
  component: FamilySetupPage
});

function FamilySetupPage() {
  const router = useRouter();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const { isAuthenticated, userEmail, families, activeInvites } = Route.useLoaderData();
  const ownedFamilies = families.filter((family) => family.role === "owner");

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutFn();
      await router.invalidate();
      await navigate({ to: "/" });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <section className="flex flex-col gap-6 pt-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">가족 관리</h1>
        <p className="text-sm text-muted-foreground">가족 그룹과 초대를 관리해요.</p>
      </header>
      {!isAuthenticated ? (
        <PageState
          title="로그인이 필요해요"
          description="로그인하고 가족 그룹을 만들거나 참여해보세요."
          action={{ href: "/auth", label: "로그인" }}
        />
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">로그인된 계정</p>
                <p className="truncate text-sm font-medium">{userEmail ?? "Google 계정"}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleSignOut} disabled={signingOut}>
                {signingOut ? "로그아웃 중..." : "로그아웃"}
              </Button>
            </CardContent>
          </Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col gap-5">
              {families.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>연결된 가족</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-3">
                      {families.map((family) => (
                        <li key={family.id} className="flex items-center justify-between gap-3">
                          <span className="font-medium">{family.name}</span>
                          <Badge variant="secondary">{roleLabels[family.role]}</Badge>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ) : (
                <FamilySetupForm />
              )}
              {ownedFamilies.length > 0 && <FamilyInviteForm ownedFamilies={ownedFamilies} />}
              <FamilyAllowlistForm ownedFamilies={ownedFamilies} />
            </div>
            <div className="flex flex-col gap-5">
              <FamilyJoinForm />
              {activeInvites.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>사용 가능한 초대 코드</CardTitle>
                    <CardDescription>함께 사용할 가족에게 코드를 보내주세요.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-4">
                      {activeInvites.map((invite) => (
                        <li key={invite.id} className="flex flex-col gap-1.5">
                          <p className="text-sm font-medium">{invite.familyName}</p>
                          <p className="select-all font-mono text-xl font-semibold tracking-widest">
                            {invite.inviteCode}
                          </p>
                          <p className="text-xs text-subtle tabular-nums">
                            {new Intl.DateTimeFormat("ko-KR", {
                              dateStyle: "medium",
                              timeStyle: "short",
                              timeZone: "Asia/Seoul"
                            }).format(new Date(invite.expiresAt))}
                            까지
                          </p>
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
