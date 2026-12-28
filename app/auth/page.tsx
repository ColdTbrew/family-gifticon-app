import { redirect } from "next/navigation";
import { GoogleLoginButton } from "@/components/google-login-button";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AuthPage() {
  let isAuthenticated = false;

  try {
    const { data } = await getCurrentUser();
    isAuthenticated = Boolean(data.user);
  } catch {
    isAuthenticated = false;
  }

  if (isAuthenticated) redirect("/");

  return (
    <section className="mx-auto flex max-w-sm flex-col gap-10 py-20 sm:py-28">
      <header className="flex flex-col gap-4">
        <h1 className="text-[28px] font-bold tracking-[-0.8px]">우리 가족의 기프티콘,<br />패밀리 콘</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">흩어진 기프티콘을 모아두고<br />가족과 함께 사용해보세요.</p>
      </header>
      <GoogleLoginButton />
    </section>
  );
}
