import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { GifticonDetail } from "@/components/gifticon-detail";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { gifticonBadge, shortDate } from "@/lib/gifticon-presentation";
import type { Gifticon } from "@/lib/types";

function GifticonTile({
  item,
  today,
  readOnly,
  priority
}: {
  item: Gifticon;
  today: string;
  readOnly: boolean;
  priority: boolean;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const badge = gifticonBadge(item, today);
  const metadata =
    item.status === "used" && item.usedAt
      ? `${shortDate(item.usedAt)} 사용`
      : `${shortDate(item.expiresAt)}까지`;

  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            className="group block w-full min-w-0 rounded-xl text-left"
            aria-label={`${item.brand} ${item.title} 상세 보기`}
          />
        }
      >
        <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#F4F4F4]">
          {item.imageUrl && failedImage !== item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt=""
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              decoding={priority ? "auto" : "async"}
              className="h-full w-full object-cover object-top"
              onError={() => setFailedImage(item.imageUrl)}
            />
          ) : (
            <span className="flex h-full items-center justify-center text-subtle">
              <ImageIcon className="size-7" strokeWidth={1.2} aria-hidden="true" />
            </span>
          )}
          <Badge variant={badge.variant} className="absolute left-2 top-2">
            {badge.label}
          </Badge>
        </span>
        <span className="mt-[7px] block truncate px-0.5 text-xs font-medium text-muted-foreground">
          {item.brand}
        </span>
        <span className="mt-0.5 line-clamp-2 px-0.5 text-[14.5px] font-semibold leading-snug tracking-[-0.3px]">
          {item.title}
        </span>
        <span className="mt-[3px] block truncate px-0.5 text-xs font-medium text-subtle tabular-nums">
          {metadata}
          {item.registrantName ? ` · ${item.registrantName}` : ""}
        </span>
      </DialogTrigger>
      <GifticonDetail item={item} today={today} readOnly={readOnly} />
    </Dialog>
  );
}

export function GifticonGrid({
  gifticons,
  today,
  readOnly = false
}: {
  gifticons: Gifticon[];
  today: string;
  readOnly?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-x-2.5 gap-y-4 sm:grid-cols-3 md:grid-cols-4 md:gap-x-4 md:gap-y-6">
      {gifticons.map((item, index) => (
        <GifticonTile
          key={item.id}
          item={item}
          today={today}
          readOnly={readOnly}
          priority={index < 4}
        />
      ))}
    </div>
  );
}
