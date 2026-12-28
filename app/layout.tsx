import type { Metadata, Viewport } from "next";
import { ReactNode, Suspense } from "react";
import { Navigation } from "@/components/navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "패밀리 콘",
  description: "가족이 함께 관리하는 기프티콘 앱",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/icons/family-gifticon-192.png",
        sizes: "192x192",
        type: "image/png"
      }
    ],
    apple: [
      {
        url: "/icons/family-gifticon-180.png",
        sizes: "180x180",
        type: "image/png"
      }
    ]
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "패밀리 콘"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF"
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <Suspense
          fallback={
            <div
              className="h-[52px] border-b bg-white/95"
              aria-hidden="true"
            />
          }
        >
          <Navigation />
        </Suspense>
        <main className="mx-auto max-w-5xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pb-12">{children}</main>
      </body>
    </html>
  );
}
