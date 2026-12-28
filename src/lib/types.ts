export type GifticonStatus = "available" | "used" | "expired";

export type Gifticon = {
  id: string;
  title: string;
  brand: string;
  barcode: string;
  expiresAt: string;
  status: GifticonStatus;
  imageUrl: string | null;
  usedAt: string | null;
  memo?: string | null;
  createdAt?: string | null;
  createdBy?: string | null;
  registrantName?: string | null;
};
