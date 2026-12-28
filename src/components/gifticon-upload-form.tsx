import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { UploadIcon } from "lucide-react";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { FamilyOption } from "@/lib/data/families";
import { compressGifticonImage } from "@/lib/image-compression";
import { createGifticonFn, type GifticonUploadState } from "@/server/gifticons";

const initialState: GifticonUploadState = { status: "idle", message: null };

export function GifticonUploadForm({
  families,
  readOnly = false
}: {
  families: FamilyOption[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<GifticonUploadState>(initialState);
  const [pending, setPending] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status !== "success") return;
    formRef.current?.reset();
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setSelectedFileName(null);
  }, [state.status]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    setSelectedFileName(file ? file.name : null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || pending) return;
    setPending(true);
    try {
      const formData = new FormData(event.currentTarget);
      const rawImage = formData.get("image");
      if (rawImage instanceof File && rawImage.size > 0) {
        const optimized = await compressGifticonImage(rawImage);
        formData.set("image", optimized, optimized.name);
      }
      const result = await createGifticonFn({ data: formData });
      setState(result);
      if (result.status === "success") {
        await router.invalidate();
      }
    } catch {
      setState({
        status: "error",
        message: "등록 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요."
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FormStatusAlert status={state.status} message={state.message} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="gifticon-image">기프티콘 사진</FieldLabel>
          <label
            htmlFor="gifticon-image"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed bg-muted/40 p-6 text-center transition hover:bg-muted/70"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="선택한 기프티콘 미리보기"
                className="max-h-72 w-full object-contain"
              />
            ) : (
              <>
                <UploadIcon className="size-7 text-subtle" strokeWidth={1.5} aria-hidden="true" />
                <span className="text-sm font-medium">사진을 선택해 올려주세요</span>
                <span className="text-xs text-subtle">JPG, PNG, WebP, HEIC · 최대 10MB</span>
              </>
            )}
          </label>
          <Input
            id="gifticon-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            required
            onChange={handleImageChange}
            className="sr-only"
          />
          {selectedFileName && <FieldDescription>{selectedFileName}</FieldDescription>}
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-family">가족</FieldLabel>
          <NativeSelect
            id="gifticon-family"
            name="familyId"
            className="w-full"
            defaultValue={families[0]?.id ?? ""}
            required
          >
            {families.map((family) => (
              <NativeSelectOption key={family.id} value={family.id}>
                {family.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <FieldGroup className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="gifticon-brand">브랜드</FieldLabel>
            <Input id="gifticon-brand" name="brand" placeholder="예: 스타벅스" required />
          </Field>
          <Field>
            <FieldLabel htmlFor="gifticon-expires-at">만료일</FieldLabel>
            <Input id="gifticon-expires-at" name="expiresAt" type="date" required />
          </Field>
        </FieldGroup>
        <Field>
          <FieldLabel htmlFor="gifticon-title">
            상품명 <span className="font-normal text-subtle">선택</span>
          </FieldLabel>
          <Input id="gifticon-title" name="title" placeholder="예: 아이스 카페 아메리카노 T" />
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-barcode">
            바코드 번호 <span className="font-normal text-subtle">선택</span>
          </FieldLabel>
          <Input
            id="gifticon-barcode"
            name="barcode"
            placeholder="쿠폰에 적힌 번호를 입력해주세요"
            className="tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-memo">
            메모 <span className="font-normal text-subtle">선택</span>
          </FieldLabel>
          <Textarea
            id="gifticon-memo"
            name="memo"
            placeholder="사용처나 남은 금액을 적어두세요"
            rows={3}
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-3 [&>button]:w-full">
        <SubmitButton
          idleLabel="기프티콘 등록"
          pendingLabel="등록 중..."
          pending={pending}
          disabled={readOnly}
        />
        {readOnly && (
          <p className="text-center text-xs text-subtle">미리보기에서는 등록되지 않아요.</p>
        )}
      </div>
    </form>
  );
}
