"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePlusIcon } from "lucide-react";
import { createGifticon, type GifticonUploadState } from "@/app/gifticons/new/actions";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { FamilyOption } from "@/lib/data/families";

export function GifticonUploadForm({ families, readOnly = false }: { families: FamilyOption[]; readOnly?: boolean }) {
  const initialState: GifticonUploadState = { status: "idle", message: null };
  const [state, formAction] = useActionState(createGifticon, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  useEffect(() => {
    setPreviewFailed(false);
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <form ref={formRef} action={readOnly ? undefined : formAction}
      onSubmit={readOnly ? (event) => event.preventDefault() : undefined}
      onReset={() => { setFile(null); setFileError(null); }} className="flex flex-col gap-6">
      <FormStatusAlert message={state.message} status={state.status} />
      <FieldGroup>
        <Field data-invalid={Boolean(fileError)}>
          <FieldLabel htmlFor="gifticon-image">기프티콘 이미지</FieldLabel>
          <div className="relative flex min-h-44 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-input bg-muted/50 p-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
            {previewUrl && !previewFailed ? (
              <Image src={previewUrl} alt="선택한 기프티콘 미리보기" width={600} height={600} unoptimized className="max-h-72 w-full object-contain" onError={() => setPreviewFailed(true)} />
            ) : (
              <>
                <ImagePlusIcon className="mb-1 size-7 text-muted-foreground" strokeWidth={1.4} aria-hidden="true" />
                <span className="text-sm font-medium">{previewFailed ? "이미지를 선택했어요" : "이미지를 선택하거나 여기에 놓아주세요"}</span>
                <span className="text-xs text-subtle">{previewFailed ? "이 파일은 미리보기를 지원하지 않아요" : "바코드가 잘 보이는 원본 이미지를 올려주세요"}</span>
              </>
            )}
            {file && <span className="max-w-full truncate text-xs text-muted-foreground">{file.name} · 눌러서 변경</span>}
            <input id="gifticon-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" required
              aria-describedby="gifticon-image-help" aria-invalid={Boolean(fileError)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              onChange={(event) => {
                const selected = event.target.files?.[0] ?? null;
                const error = selected && selected.size > 10 * 1024 * 1024 ? "이미지는 10MB 이하로 선택해주세요." : null;
                event.target.setCustomValidity(error ?? "");
                setFileError(error);
                setFile(selected);
              }} />
          </div>
          <FieldDescription id="gifticon-image-help">JPG, PNG, WebP, HEIC · 최대 10MB</FieldDescription>
          {fileError && <p role="alert" className="text-sm">{fileError}</p>}
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-family">공유할 가족</FieldLabel>
          <NativeSelect id="gifticon-family" name="familyId" className="w-full" defaultValue={families[0]?.id ?? ""} required>
            {families.map((family) => <NativeSelectOption key={family.id} value={family.id}>{family.name}</NativeSelectOption>)}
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
          <FieldLabel htmlFor="gifticon-title">상품명 <span className="font-normal text-subtle">선택</span></FieldLabel>
          <Input id="gifticon-title" name="title" placeholder="예: 아이스 카페 아메리카노 T" />
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-barcode">바코드 번호 <span className="font-normal text-subtle">선택</span></FieldLabel>
          <Input id="gifticon-barcode" name="barcode" placeholder="쿠폰에 적힌 번호를 입력해주세요" className="tabular-nums" />
        </Field>
        <Field>
          <FieldLabel htmlFor="gifticon-memo">메모 <span className="font-normal text-subtle">선택</span></FieldLabel>
          <Textarea id="gifticon-memo" name="memo" placeholder="사용처나 남은 금액을 적어두세요" rows={3} />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-3 [&>button]:w-full">
        <SubmitButton idleLabel="기프티콘 등록" pendingLabel="등록 중..." disabled={readOnly} />
        {readOnly && <p className="text-center text-xs text-subtle">미리보기에서는 등록되지 않아요.</p>}
      </div>
    </form>
  );
}
