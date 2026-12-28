import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { NavigationLinks } from "@/components/navigation-links";
import { getAuthStatusFn } from "@/server/auth";
import appCss from "@/styles/globals.css?url";

export const Route = createRootRoute({
  loader: () => getAuthStatusFn(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#FFFFFF" },
      { title: "패밀리 콘" },
      { name: "description", content: "가족이 함께 관리하는 기프티콘 앱" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "패밀리 콘" }
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
        crossOrigin: "anonymous"
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icons/family-gifticon-192.png", sizes: "192x192", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/family-gifticon-180.png", sizes: "180x180", type: "image/png" }
    ]
  }),
  component: RootLayout
});

function RootLayout() {
  const { isAuthenticated, vapidPublicKey } = Route.useLoaderData();

  return (
    <html lang="ko">
      <head>
        <HeadContent />
      </head>
      <body>
        <NavigationLinks isAuthenticated={isAuthenticated} vapidPublicKey={vapidPublicKey} />
        <main className="mx-auto max-w-5xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pb-12">
          <Outlet />
        </main>
        <Scripts />
      </body>
    </html>
  );
}
