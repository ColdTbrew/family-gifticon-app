import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { CheckIcon, CopyIcon, ImageIcon } from "lucide-react";
import { markGifticonAvailableFn, markGifticonUsedFn } from "@/server/gifticons";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { gifticonBadge } from "@/lib/gifticon-presentation";
import type { Gifticon } from "@/lib/types";

export function GifticonDetail({ item, today, readOnly = false }: { item: Gifticon; today: string; readOnly?: boolean }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const badge = gifticonBadge(item, today);
  const isUsed = item.status === "used";

  async function copyBarcode() {
    try {
      await navigator.clipboard.writeText(item.barcode);
      setCopied(true);
      setError(null);
    } catch {
      setError("복사하지 못했어요. 번호를 길게 눌러 복사해주세요.");
    }
  }

  async function toggleUsed(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || pending) return;
    setError(null);
    setPending(true);
    try {
      await (isUsed ? markGifticonAvailableFn : markGifticonUsedFn)({
        data: { gifticonId: item.id }
      });
      await router.invalidate();
    } catch {
      setError("변경하지 못했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogHeader className="pr-7">
        <DialogDescription>{item.brand}</DialogDescription>
        <DialogTitle className="text-lg font-semibold leading-snug">{item.title}</DialogTitle>
      </DialogHeader>
      <div className="overflow-hidden rounded-xl border bg-muted">
        {item.imageUrl && !imageFailed ? (
          <img
            src={item.imageUrl}
            alt={`${item.title} 기프티콘 원본`}
            className="max-h-[38dvh] w-full object-contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-subtle">
            <ImageIcon className="size-8" strokeWidth={1.2} aria-hidden="true" />
            <p className="text-xs">{imageFailed ? "이미지를 불러오지 못했어요" : "등록된 이미지가 없어요"}</p>
          </div>
        )}
      </div>
      {imageFailed && item.imageUrl && <a href={item.imageUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">원본 이미지 열기</a>}
      <div className="flex items-center justify-between gap-3">
        <Badge variant={badge.variant}>{badge.label}</Badge>
        {isUsed && item.usedAt && <span className="text-xs text-subtle tabular-nums">{item.usedAt.slice(0, 10).replaceAll("-", ".")} 사용</span>}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
        <dt className="text-muted-foreground">만료일</dt>
        <dd className="tabular-nums">{item.expiresAt.replaceAll("-", ".")}</dd>
        {item.registrantName && <><dt className="text-muted-foreground">등록한 가족</dt><dd>{item.registrantName}</dd></>}
        {item.memo && <><dt className="text-muted-foreground">메모</dt><dd className="whitespace-pre-wrap break-words">{item.memo}</dd></>}
      </dl>
      {item.barcode && (
        <>
          <Separator />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="mb-1 text-xs text-muted-foreground">바코드 번호</p>
              <p className="select-all break-all font-mono text-base tabular-nums">{item.barcode}</p>
            </div>
            <Button variant="outline" size="sm" onClick={copyBarcode}>
              {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
              <span role="status">{copied ? "복사됨" : "복사"}</span>
            </Button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-secondary-foreground">{error}</p>}
      <form onSubmit={toggleUsed} className="flex flex-col pt-1 [&>button]:w-full">
        <SubmitButton
          idleLabel={isUsed ? "사용 취소" : "사용 완료"}
          pendingLabel="변경 중..."
          pending={pending}
          disabled={readOnly || item.status === "expired"}
          variant={isUsed ? "outline" : "default"}
        />
      </form>
      {readOnly && <p className="text-center text-xs text-subtle">미리보기에서는 사용 상태를 변경할 수 없어요.</p>}
    </DialogContent>
  );
}
