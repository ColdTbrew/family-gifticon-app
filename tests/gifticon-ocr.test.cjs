const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const { createJiti } = require("jiti");
const jiti = createJiti(__filename, { alias: { "@": path.resolve(__dirname, "..", "src") } });
const { parseGifticonOcr, normalizeExpiryDate } = jiti("../src/lib/gifticon-ocr.ts");

test("normalizes Korean expiry date formats to YYYY-MM-DD", () => {
  for (const [input, expected] of [
    ["2027-01-15", "2027-01-15"],
    ["2027.01.15", "2027-01-15"],
    ["2027/1/5", "2027-01-05"],
    ["2027년 1월 15일", "2027-01-15"],
    ["2027년 01월 15일까지", "2027-01-15"],
    ["~2027.01.15", "2027-01-15"],
    ["유효기간 : ~2027. 01. 15", "2027-01-15"],
    ["2027.01.15 까지", "2027-01-15"],
    ["２０２７．１．５", "2027-01-05"],
    ["27.01.15", "2027-01-15"],
    ["20270115", "2027-01-15"]
  ]) assert.equal(normalizeExpiryDate(input), expected, input);
});

test("rejects impossible calendar dates and unreadable values", () => {
  for (const input of ["2027-02-30", "2027.13.01", "2027년 4월 31일", "2027/00/10", "", "없음", null, undefined]) {
    assert.equal(normalizeExpiryDate(input), null, String(input));
  }
  assert.equal(normalizeExpiryDate("2028-02-29"), "2028-02-29");
});

test("parses plain, fenced, and prose-wrapped model JSON", () => {
  const expected = { brand: "스타벅스", title: "아이스 카페 아메리카노 T", expiresAt: "2027-01-15" };
  assert.deepEqual(parseGifticonOcr('{"brand":"스타벅스","title":"아이스 카페 아메리카노 T","expiresAt":"2027-01-15"}'), expected);
  assert.deepEqual(parseGifticonOcr("```json\n{\"brand\":\"스타벅스\",\"title\":\"아이스 카페 아메리카노 T\",\"expiresAt\":\"2027.01.15\"}\n```"), expected);
  assert.deepEqual(parseGifticonOcr("다음은 결과입니다:\n```json\n{\n  \"brand\": \" 스타벅스 \",\n  \"title\": \"아이스 카페 아메리카노 T\",\n  \"expiresAt\": \"2027년 01월 15일까지\"\n}\n```"), expected);
});

test("parses Workers AI response shapes", () => {
  const expected = { brand: "BHC", title: "뿌링클 + 콜라 1.25L", expiresAt: "2027-03-05" };
  assert.deepEqual(parseGifticonOcr({ response: { brand: "BHC", title: "뿌링클 + 콜라 1.25L", expiresAt: "~2027/03/05" } }), expected);
  assert.deepEqual(parseGifticonOcr({ response: "```json\n{\"brand\":\"BHC\",\"title\":\"뿌링클 + 콜라 1.25L\",\"expiresAt\":\"2027-03-05\"}\n```" }), expected);
  assert.deepEqual(parseGifticonOcr({ choices: [{ message: { content: '{"brand":"BHC","title":"뿌링클 + 콜라 1.25L","expiresAt":"2027-03-05"}' } }] }), expected);
  assert.deepEqual(parseGifticonOcr({ brand: "BHC", title: "뿌링클 + 콜라 1.25L", expires_at: "2027/3/5" }), expected);
});

test("recovers fields from truncated JSON and keeps partial results", () => {
  assert.deepEqual(
    parseGifticonOcr('```json\n{"brand":"배스킨라빈스","title":"파인트 아이스크림","expiresAt":"2027년 1월 15일'),
    { brand: "배스킨라빈스", title: "파인트 아이스크림", expiresAt: "2027-01-15" }
  );
  assert.deepEqual(
    parseGifticonOcr('{"brand":"올리브영","title":null,"expiresAt":null}'),
    { brand: "올리브영", title: null, expiresAt: null }
  );
  assert.deepEqual(
    parseGifticonOcr('{"brand":"투썸플레이스","title":"없음","expiresAt":"2027-02-30"}'),
    { brand: "투썸플레이스", title: null, expiresAt: null }
  );
});

test("returns null when the model output has nothing usable", () => {
  for (const output of [null, undefined, 42, "", "이미지를 읽을 수 없습니다.", "{}", { response: null }, { choices: [] }, '{"brand":null,"title":"","expiresAt":"모름"}']) {
    assert.equal(parseGifticonOcr(output), null, JSON.stringify(output));
  }
});

test("trims and caps long text fields", () => {
  const long = "가".repeat(120);
  const result = parseGifticonOcr({ brand: "  교촌\n치킨 ", title: long, expiresAt: "2027-01-15" });
  assert.equal(result.brand, "교촌 치킨");
  assert.equal(result.title.length, 80);
});
