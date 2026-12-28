import { createServerFn } from "@tanstack/react-start";
import { getCurrentUser } from "@/lib/auth/current-user";
import { fetchCurrentUserGifticons } from "@/lib/data/gifticons";
import { koreanToday } from "@/lib/date";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const GIFTICON_IMAGE_BUCKET = "gifticon-images";
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

export type GifticonUploadState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isAllowedImageType(contentType: string): boolean {
  return ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(
    contentType
  );
}

export const getGifticonsFn = createServerFn({ method: "GET" }).handler(async () => {
  const result = await fetchCurrentUserGifticons();
  return {
    ...result,
    today: koreanToday()
  };
});

export const markGifticonUsedFn = createServerFn({ method: "POST" })
  .validator((data: { gifticonId: string }) => data)
  .handler(async ({ data }) => {
    const gifticonId = data.gifticonId.trim();
    if (!gifticonId) return { ok: false };

    const supabase = createSupabaseServerClient();
    const { data: authData, error: authError } = await getCurrentUser();
    if (authError || !authData.user) return { ok: false };

    const userId = authData.user.id;
    const usedAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("gifticons")
      .update({
        status: "used",
        used_at: usedAt,
        used_by: userId
      })
      .eq("id", gifticonId)
      .eq("status", "available");

    if (updateError) {
      console.error("markGifticonUsed failed:", updateError.message);
      return { ok: false };
    }

    const { error: eventError } = await supabase.from("gifticon_events").insert({
      gifticon_id: gifticonId,
      event_type: "used",
      actor_id: userId,
      payload: {}
    });

    if (eventError) {
      console.error("gifticon used event failed:", eventError.message);
    }

    return { ok: true };
  });

export const markGifticonAvailableFn = createServerFn({ method: "POST" })
  .validator((data: { gifticonId: string }) => data)
  .handler(async ({ data }) => {
    const gifticonId = data.gifticonId.trim();
    if (!gifticonId) return { ok: false };

    const supabase = createSupabaseServerClient();
    const { data: authData, error: authError } = await getCurrentUser();
    if (authError || !authData.user) return { ok: false };

    const userId = authData.user.id;

    const { error: updateError } = await supabase
      .from("gifticons")
      .update({
        status: "available",
        used_at: null,
        used_by: null
      })
      .eq("id", gifticonId)
      .eq("status", "used");

    if (updateError) {
      console.error("markGifticonAvailable failed:", updateError.message);
      return { ok: false };
    }

    const { error: eventError } = await supabase.from("gifticon_events").insert({
      gifticon_id: gifticonId,
      event_type: "updated",
      actor_id: userId,
      payload: { status: "available" }
    });

    if (eventError) {
      console.error("gifticon available event failed:", eventError.message);
    }

    return { ok: true };
  });

export const createGifticonFn = createServerFn({ method: "POST" })
  .validator((formData: FormData) => formData)
  .handler(async ({ data: formData }): Promise<GifticonUploadState> => {
    const supabase = createSupabaseServerClient();
    const { data: authData, error: authError } = await getCurrentUser();

    if (authError || !authData.user) {
      return {
        status: "error",
        message: "로그인 후 등록할 수 있습니다."
      };
    }

    const familyId = getString(formData, "familyId");
    const title = getString(formData, "title");
    const brand = getString(formData, "brand");
    const barcode = getString(formData, "barcode");
    const expiresAt = getString(formData, "expiresAt");
    const memo = getString(formData, "memo");
    const image = formData.get("image");

    if (!familyId || !brand || !expiresAt) {
      return {
        status: "error",
        message: "브랜드와 만료일은 필수입니다."
      };
    }

    if (!(image instanceof File) || image.size === 0) {
      return {
        status: "error",
        message: "기프티콘 사진은 필수입니다."
      };
    }

    const { data: membership, error: membershipError } = await supabase
      .from("family_members")
      .select("family_id")
      .eq("family_id", familyId)
      .limit(1)
      .maybeSingle();

    if (membershipError || !membership) {
      return {
        status: "error",
        message: "선택한 가족에 등록할 권한이 없습니다."
      };
    }

    if (image.size > MAX_IMAGE_SIZE_BYTES) {
      return {
        status: "error",
        message: "이미지는 10MB 이하만 업로드할 수 있습니다."
      };
    }

    if (!isAllowedImageType(image.type)) {
      return {
        status: "error",
        message: "JPG, PNG, WebP, HEIC 이미지 파일만 업로드할 수 있습니다."
      };
    }

    const gifticonId = crypto.randomUUID();
    const extension = image.name.includes(".")
      ? image.name.split(".").pop()?.toLowerCase() ?? "jpg"
      : image.type.split("/").pop() ?? "jpg";

    const uploadedStoragePath = `${familyId}/${gifticonId}/original.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(GIFTICON_IMAGE_BUCKET)
      .upload(uploadedStoragePath, image, {
        cacheControl: "3600",
        contentType: image.type,
        upsert: false
      });

    if (uploadError) {
      return {
        status: "error",
        message: uploadError.message.includes("Bucket not found")
          ? "이미지 저장소가 아직 준비되지 않았습니다. Supabase 마이그레이션을 먼저 적용해주세요."
          : `이미지 업로드에 실패했습니다: ${uploadError.message}`
      };
    }

    const { error: insertError } = await supabase.from("gifticons").insert({
      id: gifticonId,
      family_id: familyId,
      title: title || null,
      brand,
      barcode: barcode || null,
      expires_at: expiresAt,
      memo: memo || null,
      created_by: authData.user.id
    });

    if (insertError) {
      await supabase.storage.from(GIFTICON_IMAGE_BUCKET).remove([uploadedStoragePath]);
      return {
        status: "error",
        message: `기프티콘을 저장하지 못했습니다: ${insertError.message}`
      };
    }

    const { error: imageInsertError } = await supabase.from("gifticon_images").insert({
      gifticon_id: gifticonId,
      storage_path: uploadedStoragePath
    });

    if (imageInsertError) {
      await supabase.from("gifticons").delete().eq("id", gifticonId);
      await supabase.storage.from(GIFTICON_IMAGE_BUCKET).remove([uploadedStoragePath]);
      return {
        status: "error",
        message: `이미지 정보를 저장하지 못했습니다: ${imageInsertError.message}`
      };
    }

    const { error: eventError } = await supabase.from("gifticon_events").insert({
      gifticon_id: gifticonId,
      event_type: "created",
      actor_id: authData.user.id,
      payload: {
        hasImage: true
      }
    });

    if (eventError) {
      console.error("gifticon created event failed:", eventError.message);
    }

    return {
      status: "success",
      message: "기프티콘과 이미지가 함께 등록되었습니다."
    };
  });
