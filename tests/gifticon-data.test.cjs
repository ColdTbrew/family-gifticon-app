const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const { createJiti } = require("jiti");
const fixture = path.resolve(__dirname, "fixtures/gifticon-data.cjs");
const jiti = createJiti(__filename, { moduleCache: false, alias: {
  "@/lib/supabase/server": fixture,
  "@/lib/auth/current-user": fixture,
  "@/lib/data/gifticon-image-urls": fixture,
  "@": path.resolve(__dirname, "..")
} });
const { scenario } = require(fixture);
const { fetchCurrentUserGifticons } = jiti("../lib/data/gifticons.ts");

test("unavailable or RLS-hidden profiles never hide the main gifticon list", async () => {
  for (const failure of ["hidden", "query-error", "network-error"]) {
    scenario.profiles = [];
    scenario.profileError = failure === "query-error" ? { message: "permission denied" } : null;
    scenario.throwProfiles = failure === "network-error";
    const result = await fetchCurrentUserGifticons();
    assert.equal(result.isAuthenticated, true);
    assert.equal(result.errorMessage, null);
    assert.equal(result.gifticons.length, 1);
    assert.equal(result.gifticons[0].registrantName, null);
    assert.equal(result.gifticons[0].imageUrl, "https://example.test/signed-image");
    assert.equal(result.gifticons[0].memo, "가족과 함께");
    assert.equal(result.gifticons[0].createdBy, "registrant");
    assert.equal(result.gifticons[0].createdAt, "2026-12-01T00:00:00Z");
  }
});

test("visible profiles use full name or email prefix without exposing email addresses", async () => {
  scenario.profileError = null;
  scenario.throwProfiles = false;
  for (const [full_name, email, expected] of [[" 엄마 ", "mom@example.test", "엄마"], [null, "family@example.test", "family"], [" ", null, null]]) {
    scenario.profiles = [{ id: "registrant", full_name, email }];
    const result = await fetchCurrentUserGifticons();
    assert.equal(result.gifticons[0].registrantName, expected);
  }
  for (const column of ["memo", "created_at", "created_by"]) assert.ok(scenario.columns.includes(column));
});
