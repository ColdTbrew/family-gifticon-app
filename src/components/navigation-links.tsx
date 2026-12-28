import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BellIcon, CalendarIcon, HouseIcon, SearchIcon, SquarePlusIcon, UsersRoundIcon } from "lucide-react";
import { PushNotificationControl } from "@/components/push-notification-control";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const tabs = [
  { label: "홈", href: "/", icon: HouseIcon, view: "home" },
  { label: "캘린더", href: "/calendar", icon: CalendarIcon, view: "calendar" },
  { label: "등록", href: "/gifticons/new", icon: SquarePlusIcon, view: "new" }
];

export function NavigationLinks({ isAuthenticated, vapidPublicKey }: {
  isAuthenticated: boolean;
  vapidPublicKey: string;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const searchParams = new URLSearchParams(location.searchStr);
  const preview = pathname === "/dev/preview";
  const currentView = preview ? searchParams.get("view") ?? "home" : tabs.find((tab) => tab.href === pathname)?.view;
  const linkPropsFor = (tab: typeof tabs[number]) =>
    preview
      ? { to: "/dev/preview" as const, search: tab.view === "home" ? {} : { view: tab.view } }
      : { to: tab.href as "/" | "/calendar" | "/gifticons/new" };

  function openSearch() {
    if (pathname === "/" || (preview && currentView === "home")) {
      window.dispatchEvent(new Event("gifticon:search"));
    } else {
      void navigate({ to: preview ? "/dev/preview" : "/", search: { search: "1" } });
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[52px] max-w-5xl items-center justify-between pl-5 pr-2 md:px-6">
          <Link to="/" className="shrink-0 text-xl font-bold tracking-[-0.5px]">패밀리 콘</Link>
          <div className="flex items-center gap-2 md:gap-6">
            <nav aria-label="주 메뉴" className="hidden items-center gap-6 md:flex">
              {tabs.map((tab) => (
                <Link key={tab.href} {...linkPropsFor(tab)} aria-current={currentView === tab.view ? "page" : undefined}
                  className={cn("py-3 text-sm font-medium text-muted-foreground", currentView === tab.view && "font-semibold text-foreground")}>
                  {tab.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center">
              <Button variant="ghost" size="icon" aria-label="기프티콘 검색" onClick={openSearch}>
                <SearchIcon className="size-[22px]" strokeWidth={1.8} />
              </Button>
              <Dialog>
                <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="알림 설정" />}>
                  <BellIcon className="size-[22px]" strokeWidth={1.8} />
                </DialogTrigger>
                <DialogContent keepMounted={isAuthenticated && !preview}>
                  <DialogHeader>
                    <DialogTitle>알림 설정</DialogTitle>
                    <DialogDescription>이 기기에서 받을 만료 알림을 관리해요.</DialogDescription>
                  </DialogHeader>
                  {isAuthenticated && !preview ? (
                    <PushNotificationControl vapidPublicKey={vapidPublicKey} />
                  ) : (
                    <div className="flex flex-col gap-4 py-2">
                      <p className="text-sm text-muted-foreground">
                        {preview ? "미리보기에서는 알림을 설정할 수 없어요." : "로그인하면 기프티콘 만료 전에 알림을 받을 수 있어요."}
                      </p>
                      {!preview && <Link to="/auth" className={buttonVariants()}>로그인</Link>}
                    </div>
                  )}
                </DialogContent>
              </Dialog>
              <Link to={isAuthenticated ? "/family/setup" : "/auth"}
                className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="가족 및 계정 설정">
                <UsersRoundIcon className="size-[21px]" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </header>
      <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-3 px-5">
          {tabs.map(({ icon: Icon, ...tab }) => (
            <Link key={tab.href} {...linkPropsFor({ ...tab, icon: Icon })} aria-current={currentView === tab.view ? "page" : undefined}
              className={cn("flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-inactive", currentView === tab.view && "font-semibold text-foreground")}>
              <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
              {tab.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
