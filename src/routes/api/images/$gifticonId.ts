import { createFileRoute } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/auth/current-user";
import { hashStoragePath } from "@/lib/gifticon-image-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const IMAGE_BUCKET = "gifticon-images";

function inferContentType(storagePath: string, blobType?: string): string {
  if (blobType && blobType.startsWith("image/")) {
    return blobType;
  }
  const ext = storagePath.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "heic":
      return "image/heic";
    case "heif":
      return "image/heif";
    default:
      return "image/jpeg";
  }
}

async function handleImageGet(request: Request, gifticonId: string): Promise<Response> {
  if (!gifticonId) {
    return new Response("Not Found", { status: 404 });
  }

  let isAuthenticated = false;
  try {
    const { data: authData, error: authError } = await getCurrentUser();
    isAuthenticated = Boolean(!authError && authData.user);
  } catch {
    isAuthenticated = false;
  }
  if (!isAuthenticated) {
    return new Response("Unauthorized", { status: 401 });
  }

  // RLS on gifticons & gifticon_images enforces family membership automatically.
  const supabase = createSupabaseServerClient();
  const { data: gifticon, error: queryError } = await supabase
    .from("gifticons")
    .select("id, gifticon_images ( storage_path )")
    .eq("id", gifticonId)
    .maybeSingle();

  if (queryError || !gifticon) {
    return new Response("Not Found", { status: 404 });
  }

  const images = Array.isArray(gifticon.gifticon_images) ? gifticon.gifticon_images : [];
  const storagePath = images[0]?.storage_path;
  if (!storagePath) {
    return new Response("Not Found", { status: 404 });
  }

  const versionHash = hashStoragePath(storagePath);
  const etag = `"${versionHash}"`;
  const url = new URL(request.url);
  const requestedVersion = url.searchParams.get("v");
  const cacheControl =
    requestedVersion === versionHash
      ? "private, max-age=31536000, immutable"
      : "private, max-age=604800, stale-while-revalidate=86400";

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": cacheControl,
        Vary: "Cookie"
      }
    });
  }

  const admin = createSupabaseAdminClient();
  const { data: blob, error: downloadError } = await admin.storage
    .from(IMAGE_BUCKET)
    .download(storagePath);

  if (downloadError || !blob) {
    return new Response("Failed to load image", { status: 502 });
  }

  return new Response(blob, {
    status: 200,
    headers: {
      "Content-Type": inferContentType(storagePath, blob.type),
      "Cache-Control": cacheControl,
      ETag: etag,
      Vary: "Cookie"
    }
  });
}

export const Route = createFileRoute("/api/images/$gifticonId")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleImageGet(request, params.gifticonId)
    }
  }
});
