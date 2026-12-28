"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function revalidateGifticonViews() {
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/gifticons/new");
}

export async function markGifticonUsed(formData: FormData) {
  const gifticonIdValue = formData.get("gifticonId");
  const gifticonId = typeof gifticonIdValue === "string" ? gifticonIdValue.trim() : "";

  if (!gifticonId) {
    return;
  }

  const supabase = createSupabaseServerClient();
  const { data: authData, error: authError } = await getCurrentUser();

  if (authError || !authData.user) {
    return;
  }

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
    return;
  }

  // The audit event does not affect the UI, so it is written after the response is sent.
  after(async () => {
    const { error: eventError } = await supabase.from("gifticon_events").insert({
      gifticon_id: gifticonId,
      event_type: "used",
      actor_id: userId,
      payload: {}
    });

    if (eventError) {
      console.error("gifticon used event failed:", eventError.message);
    }
  });

  revalidateGifticonViews();
}

export async function markGifticonAvailable(formData: FormData) {
  const gifticonIdValue = formData.get("gifticonId");
  const gifticonId = typeof gifticonIdValue === "string" ? gifticonIdValue.trim() : "";

  if (!gifticonId) {
    return;
  }

  const supabase = createSupabaseServerClient();
  const { data: authData, error: authError } = await getCurrentUser();

  if (authError || !authData.user) {
    return;
  }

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
    return;
  }

  after(async () => {
    const { error: eventError } = await supabase.from("gifticon_events").insert({
      gifticon_id: gifticonId,
      event_type: "updated",
      actor_id: userId,
      payload: {
        status: "available"
      }
    });

    if (eventError) {
      console.error("gifticon available event failed:", eventError.message);
    }
  });

  revalidateGifticonViews();
}
