import "server-only";

import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  user_metadata: Record<string, unknown>;
};

/**
 * Resolves the signed-in user from the verified JWT claims instead of calling the
 * Supabase Auth server. The project signs tokens with an asymmetric key, so the
 * signature is checked locally against a cached JWKS and no network round trip is
 * needed. Row Level Security still enforces access on every query.
 * Security-sensitive family actions keep using auth.getUser().
 */
export const getCurrentUser = cache(async () => {
  const supabase = createSupabaseServerClient();

  try {
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;

    if (error || !claims?.sub) {
      return { data: { user: null as CurrentUser | null }, error };
    }

    const user: CurrentUser = {
      id: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      user_metadata: (claims.user_metadata as Record<string, unknown> | undefined) ?? {}
    };

    return { data: { user: user as CurrentUser | null }, error: null };
  } catch (error) {
    return {
      data: { user: null as CurrentUser | null },
      error: error instanceof Error ? error : new Error("Failed to verify the session.")
    };
  }
});
