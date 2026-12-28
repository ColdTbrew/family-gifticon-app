import { NavigationLinks } from "@/components/navigation-links";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function Navigation() {
  let isAuthenticated = false;

  try {
    const { data } = await getCurrentUser();
    isAuthenticated = Boolean(data.user);
  } catch {
    isAuthenticated = false;
  }

  return (
    <NavigationLinks
      isAuthenticated={isAuthenticated}
      vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
    />
  );
}
