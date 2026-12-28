import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSignedImageUrlMap } from "@/lib/data/gifticon-image-urls";
import { Gifticon, GifticonStatus } from "@/lib/types";

type GifticonRow = {
  id: string;
  title: string | null;
  brand: string;
  barcode: string | null;
  expires_at: string;
  status: GifticonStatus;
  used_at: string | null;
  memo: string | null;
  created_at: string | null;
  created_by: string | null;
  gifticon_images:
    | {
        storage_path: string;
      }[]
    | null;
};

export type GifticonQueryResult = {
  gifticons: Gifticon[];
  isAuthenticated: boolean;
  errorMessage: string | null;
};

function toUserFacingErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return "데이터를 불러오는 중 알 수 없는 오류가 발생했습니다.";
  }

  if (error.message.toLowerCase().includes("fetch failed")) {
    return "Supabase 서버에 연결할 수 없습니다. 네트워크 또는 프로젝트 설정을 확인해주세요.";
  }

  return error.message;
}

function isMissingAuthSession(errorMessage: string | null | undefined): boolean {
  if (!errorMessage) {
    return false;
  }

  return errorMessage.toLowerCase().includes("auth session missing");
}

function mapGifticonRow(row: GifticonRow): Gifticon {
  return {
    id: row.id,
    title: row.title || `${row.brand} 기프티콘`,
    brand: row.brand,
    barcode: row.barcode || "",
    expiresAt: row.expires_at,
    status: row.status,
    imageUrl: null,
    usedAt: row.used_at,
    memo: row.memo,
    createdAt: row.created_at,
    createdBy: row.created_by
  };
}

export async function fetchCurrentUserGifticons(): Promise<GifticonQueryResult> {
  try {
    const supabase = createSupabaseServerClient();
    const { data: authData, error: authError } = await getCurrentUser();

    if (authError) {
      if (isMissingAuthSession(authError.message)) {
        return {
          gifticons: [],
          isAuthenticated: false,
          errorMessage: null
        };
      }

      return {
        gifticons: [],
        isAuthenticated: false,
        errorMessage: toUserFacingErrorMessage(authError)
      };
    }

    if (!authData.user) {
      return {
        gifticons: [],
        isAuthenticated: false,
        errorMessage: null
      };
    }

    const { data, error } = await supabase
      .from("gifticons")
      .select("id,title,brand,barcode,expires_at,status,used_at,memo,created_at,created_by,gifticon_images(storage_path)")
      .in("status", ["available", "used"])
      .limit(1, { referencedTable: "gifticon_images" })
      .order("expires_at", { ascending: true });

    if (error) {
      return {
        gifticons: [],
        isAuthenticated: true,
        errorMessage: error.message
      };
    }

    const rows = (data ?? []) as GifticonRow[];
    // profiles_select_self currently hides other family members. This optional
    // lookup must never turn an otherwise successful gifticon query into an error.
    const registrantNames = new Map<string, string>();
    const registrantIds = [...new Set(rows.flatMap((row) => row.created_by ? [row.created_by] : []))];
    if (registrantIds.length > 0) {
      try {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id,full_name,email")
          .in("id", registrantIds);
        if (!profileError) {
          for (const profile of profiles ?? []) {
            const name = profile.full_name?.trim() || profile.email?.split("@")[0]?.trim();
            if (name) registrantNames.set(profile.id, name.slice(0, 20));
          }
        }
      } catch {
        // Missing/inaccessible profiles leave only the optional name blank.
      }
    }

    const storagePaths = rows.flatMap((row) => {
      const path = row.gifticon_images?.[0]?.storage_path;
      return path ? [path] : [];
    });
    let signedUrlMap = new Map<string, string>();

    try {
      // Only sign paths returned by the signed-in user's gifticon query.
      signedUrlMap = await getSignedImageUrlMap(storagePaths);
    } catch (signedUrlError) {
      console.error("gifticon image signed urls failed:", signedUrlError);
    }

    return {
      gifticons: rows.map((row) => {
        const mapped = mapGifticonRow(row);
        const firstImage = row.gifticon_images?.[0];
        return {
          ...mapped,
          registrantName: row.created_by ? registrantNames.get(row.created_by) ?? null : null,
          imageUrl: firstImage ? signedUrlMap.get(firstImage.storage_path) ?? null : null
        };
      }),
      isAuthenticated: true,
      errorMessage: null
    };
  } catch (error) {
    return {
      gifticons: [],
      isAuthenticated: false,
      errorMessage: toUserFacingErrorMessage(error)
    };
  }
}
