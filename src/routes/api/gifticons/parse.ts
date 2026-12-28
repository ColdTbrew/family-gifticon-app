import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { getCurrentUser } from "@/lib/auth/current-user";
import { parseGifticonOcr } from "@/lib/gifticon-ocr";

const OCR_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif"
]);

const OCR_PROMPT = [
  "이 이미지는 한국의 모바일 기프티콘(교환권)입니다.",
  "브랜드(brand), 상품명(title), 유효기간(expiresAt)을 읽어서 JSON 객체 하나만 출력하세요.",
  '형식: {"brand": string | null, "title": string | null, "expiresAt": "YYYY-MM-DD" | null}',
  "brand는 브랜드나 사용처 이름, title은 상품명입니다. 이미지에 적힌 표기를 그대로 쓰고, 읽을 수 없는 값은 null로 두세요.",
  "설명이나 다른 문장은 쓰지 마세요."
].join("\n");

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function handleParse(request: Request): Promise<Response> {
  try {
    const { data, error } = await getCurrentUser();
    if (error || !data.user) {
      return jsonError("로그인이 필요합니다.", 401);
    }
  } catch {
    return jsonError("로그인이 필요합니다.", 401);
  }

  let image: FormDataEntryValue | null;
  try {
    const formData = await request.formData();
    image = formData.get("image");
  } catch {
    return jsonError("이미지 파일을 읽을 수 없습니다.", 400);
  }

  if (!(image instanceof File) || image.size === 0) {
    return jsonError("이미지 파일이 필요합니다.", 400);
  }
  if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
    return jsonError("JPG, PNG, WebP, HEIC 이미지만 읽을 수 있습니다.", 415);
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return jsonError("이미지는 5MB 이하만 읽을 수 있습니다.", 413);
  }

  const ai = env.AI as Ai | undefined;
  if (!ai) {
    return jsonError("이미지 인식 기능을 지금 사용할 수 없습니다. 직접 입력해주세요.", 503);
  }

  try {
    const bytes = new Uint8Array(await image.arrayBuffer());
    const output = await ai.run(OCR_MODEL, {
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: OCR_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:${image.type};base64,${toBase64(bytes)}` }
            }
          ]
        }
      ],
      max_tokens: 300,
      temperature: 0
    });

    const parsed = parseGifticonOcr(output);
    if (!parsed) {
      return jsonError("이미지에서 기프티콘 정보를 찾지 못했습니다. 직접 입력해주세요.", 422);
    }
    return Response.json(parsed);
  } catch (err) {
    console.error("gifticon parse failed", err instanceof Error ? err.message : err);
    return jsonError("이미지 인식에 실패했습니다. 직접 입력해주세요.", 502);
  }
}

export const Route = createFileRoute("/api/gifticons/parse")({
  server: {
    handlers: {
      POST: ({ request }) => handleParse(request)
    }
  }
});
