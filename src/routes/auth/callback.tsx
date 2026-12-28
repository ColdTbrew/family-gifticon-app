import { createFileRoute } from "@tanstack/react-router";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const requestUrl = new URL(request.url);
        const code = requestUrl.searchParams.get("code");
        const next = requestUrl.searchParams.get("next") ?? "/";
        const safeNext = next.startsWith("/") ? next : "/";
        const headers = new Headers({
          Location: new URL(safeNext, requestUrl.origin).toString()
        });

        if (code) {
          const supabase = createSupabaseServerClient({ responseHeaders: headers });
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (!error) {
            // If this Google account email is pre-registered for a family, auto-join on login.
            const { error: claimError } = await supabase.rpc("claim_family_memberships");
            if (claimError) {
              console.error("claim_family_memberships failed:", claimError.message);
            }
          }
        }

        return new Response(null, { status: 302, headers });
      }
    }
  }
});
