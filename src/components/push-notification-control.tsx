"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";

type PushState =
  | "checking"
  | "unsupported"
  | "needs-install"
  | "unavailable"
  | "disabled"
  | "enabling"
  | "enabled"
  | "disabling";

type PushNotificationControlProps = {
  vapidPublicKey: string;
};

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function isStandalone(): boolean {
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}

function urlBase64ToArrayBuffer(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(rawData.length));

  for (let index = 0; index < rawData.length; index += 1) {
    bytes[index] = rawData.charCodeAt(index);
  }

  return bytes.buffer;
}

async function saveSubscription(subscription: PushSubscription): Promise<void> {
  const response = await fetch("/api/push/subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON())
  });

  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(result?.error || "알림 구독을 저장하지 못했습니다.");
  }
}

export function PushNotificationControl({ vapidPublicKey }: PushNotificationControlProps) {
  const [state, setState] = useState<PushState>("checking");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function checkSubscription() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (!cancelled) setState("unsupported");
        return;
      }

      if (isIos() && !isStandalone()) {
        if (!cancelled) setState("needs-install");
        return;
      }

      if (!vapidPublicKey) {
        if (!cancelled) setState("unavailable");
        return;
      }

      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
          await saveSubscription(subscription);
        }

        if (!cancelled) setState(subscription ? "enabled" : "disabled");
      } catch (error) {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : "알림 상태를 확인하지 못했습니다.");
          setState("disabled");
        }
      }
    }

    void checkSubscription();

    return () => {
      cancelled = true;
    };
  }, [vapidPublicKey]);

  async function enableNotifications() {
    setMessage(null);
    setState("enabling");

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error(
          permission === "denied"
            ? "브라우저 설정에서 이 사이트의 알림 권한을 허용해주세요."
            : "알림을 허용해야 만료 알림을 받을 수 있습니다."
        );
      }

      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const existingSubscription = await registration.pushManager.getSubscription();
      const subscription =
        existingSubscription ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToArrayBuffer(vapidPublicKey)
        }));

      await saveSubscription(subscription);
      setState("enabled");
      setMessage("이 기기에서 D-7, D-3, D-1 만료 알림을 받습니다.");
    } catch (error) {
      setState("disabled");
      setMessage(error instanceof Error ? error.message : "알림을 켜지 못했습니다.");
    }
  }

  async function disableNotifications() {
    setMessage(null);
    setState("disabling");

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        const response = await fetch("/api/push/subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint })
        });

        if (!response.ok) {
          throw new Error("알림 구독을 해제하지 못했습니다.");
        }

        await subscription.unsubscribe();
      }

      setState("disabled");
      setMessage("이 기기의 만료 알림을 껐습니다.");
    } catch (error) {
      setState("enabled");
      setMessage(error instanceof Error ? error.message : "알림을 끄지 못했습니다.");
    }
  }

  if (state === "unsupported") {
    return <p className="text-sm text-muted-foreground">이 브라우저에서는 알림을 지원하지 않아요.</p>;
  }

  const isEnabled = state === "enabled" || state === "disabling";
  const isBusy = state === "checking" || state === "enabling" || state === "disabling";
  const isDisabled = isBusy || state === "needs-install" || state === "unavailable";

  function handleCheckedChange(checked: boolean) {
    if (checked) {
      void enableNotifications();
      return;
    }
    void disableNotifications();
  }

  return (
    <div className="flex flex-col gap-4 py-2">
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">
          {isEnabled
            ? "이 기기에서 알림을 받고 있습니다"
            : "기프티콘 만료 전에 알려드릴게요"}
        </p>
        <p>
          {state === "needs-install"
            ? "iPhone 공유 메뉴에서 홈 화면에 추가한 뒤 앱 아이콘으로 다시 열어주세요."
            : state === "unavailable"
              ? "지금은 알림을 설정할 수 없어요. 잠시 후 다시 시도해주세요."
              : "사용 가능한 기프티콘을 D-7, D-3, D-1에 알려드립니다."}
        </p>
        {message ? <p role="status">{message}</p> : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">만료 알림 받기</span>
        <div className="flex items-center gap-2">
          {isBusy ? <Spinner /> : null}
          <Switch
            checked={isEnabled}
            disabled={isDisabled}
            onCheckedChange={handleCheckedChange}
            aria-label={isEnabled ? "만료 알림 끄기" : "만료 알림 켜기"}
          />
        </div>
      </div>
    </div>
  );
}
