const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const { createJiti } = require("jiti");
const jiti = createJiti(__filename, { alias: { "@": path.resolve(__dirname, "..", "src") } });
const { gifticonBadge, filterGifticons, shortDate } = jiti("../src/lib/gifticon-presentation.ts");
const { buildExpiryCalendar } = jiti("../src/lib/calendar.ts");
const { koreanToday } = jiti("../src/lib/date.ts");

const today = "2026-12-28";
const base = { id: "coffee", title: "아이스 카페 아메리카노 T", brand: "스타벅스", expiresAt: "2026-12-30", status: "available", barcode: "", imageUrl: null, usedAt: null };

test("only expired and D<=3 items get urgency red; used always stays neutral", () => {
  for (const [date, label, variant] of [
    ["2026-12-27", "만료", "urgency"], [today, "D-Day", "urgency"],
    ["2026-12-31", "D-3", "urgency"], ["2027-01-01", "D-4", "countdown"],
    ["2027-02-11", "D-45", "countdown"]
  ]) assert.deepEqual(gifticonBadge({ ...base, expiresAt: date }, today), { label, variant });
  assert.deepEqual(gifticonBadge({ ...base, status: "used", expiresAt: "2026-01-01" }, today), { label: "사용 완료", variant: "used" });
});

test("member and brand/title search compose without mutating the source list", () => {
  const items = [
    { ...base, registrantName: "엄마" },
    { ...base, id: "dad", registrantName: "아빠" },
    { ...base, id: "icecream", brand: "배스킨라빈스", title: "파인트 아이스크림" }
  ];
  const snapshot = structuredClone(items);
  assert.deepEqual(filterGifticons(items, "엄마", " 스타벅스 ", "expiry").map((x) => x.id), ["coffee"]);
  assert.deepEqual(filterGifticons(items, null, "파인트", "expiry").map((x) => x.id), ["icecream"]);
  assert.equal(filterGifticons(items, null, "없는 상품", "expiry").length, 0);
  assert.deepEqual(items, snapshot);
});

test("newest sorting handles missing timestamps and expiry sorting crosses years", () => {
  const items = [
    { ...base, id: "unknown", expiresAt: "2027-02-11" },
    { ...base, id: "earlier", createdAt: "2026-12-01T00:00:00Z" },
    { ...base, id: "latest", expiresAt: "2027-01-04", createdAt: "2026-12-20T00:00:00Z" }
  ];
  assert.deepEqual(filterGifticons(items, null, "", "expiry").map((x) => x.id), ["earlier", "latest", "unknown"]);
  assert.deepEqual(filterGifticons(items, null, "", "newest").map((x) => x.id), ["latest", "earlier", "unknown"]);
});

test("calendar excludes used coupons, handles leap years and invalid months", () => {
  const items = [base, { ...base, id: "used", status: "used" }];
  const december = buildExpiryCalendar(items, today, "2026-12");
  assert.equal(december.days.length, 31);
  assert.equal(december.firstWeekday, 2);
  assert.equal(december.days[29].items.length, 1);
  assert.equal(december.nextMonth, "2027-01");
  assert.equal(buildExpiryCalendar([], today, "2027-01").previousMonth, "2026-12");
  assert.equal(buildExpiryCalendar([], today, "2028-02").days.length, 29);
  assert.equal(buildExpiryCalendar([], today, "2026-13").monthKey, "2026-12");
  assert.equal(buildExpiryCalendar([], today, "invalid").monthKey, "2026-12");
});

test("Korean day boundaries are independent of the Worker timezone", () => {
  assert.equal(koreanToday(new Date("2026-12-28T15:00:00Z")), "2026-12-29");
  assert.equal(koreanToday(new Date("2026-12-28T14:59:59Z")), today);
  assert.equal(shortDate("2027-01-04"), "1.4");
});
