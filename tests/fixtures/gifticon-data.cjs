const scenario = { profiles: [], profileError: null, throwProfiles: false, columns: "" };
const row = {
  id: "coupon", brand: "스타벅스", title: null, barcode: null,
  expires_at: "2026-12-30", status: "available", used_at: null,
  memo: "가족과 함께", created_at: "2026-12-01T00:00:00Z", created_by: "registrant",
  gifticon_images: [{ storage_path: "family/coupon/original.jpg" }]
};
module.exports = {
  scenario,
  getCurrentUser: async () => ({ data: { user: { id: "registrant" } }, error: null }),
  getSignedImageUrlMap: async () => new Map([["family/coupon/original.jpg", "https://example.test/signed-image"]]),
  createSupabaseServerClient: () => ({
    from(table) {
      if (table === "profiles") return {
        select() { return this; },
        async in() {
          if (scenario.throwProfiles) throw new Error("profile network failure");
          return { data: scenario.profiles, error: scenario.profileError };
        }
      };
      return {
        select(columns) { scenario.columns = columns; return this; },
        in() { return this; }, limit() { return this; },
        order: async () => ({ data: [row], error: null })
      };
    }
  })
};
