import { createServerFn } from "@tanstack/react-start";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getAuthStatusFn = createServerFn({ method: "GET" }).handler(async () => {
  let isAuthenticated = false;

  try {
    const { data } = await getCurrentUser();
    isAuthenticated = Boolean(data.user);
  } catch {
    isAuthenticated = false;
  }

  return {
    isAuthenticated,
    vapidPublicKey:
      process.env.VITE_VAPID_PUBLIC_KEY ??
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ??
      ""
  };
});

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (data.user) {
    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("user_id", data.user.id);

    if (error && !error.message.toLowerCase().includes("push_subscriptions")) {
      console.error("push subscription cleanup on sign out failed:", error.message);
    }
  }

  await supabase.auth.signOut();
  return { ok: true as const };
});
