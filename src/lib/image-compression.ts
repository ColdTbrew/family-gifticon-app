const MAX_WIDTH = 1400;
const QUALITY = 0.85;
const SKIP_UNDER_BYTES = 250 * 1024;
const SKIP_MIME_TYPES = new Set(["image/heic", "image/heif"]);

function replaceExtension(filename: string, ext: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? `${filename.slice(0, dot)}.${ext}` : `${filename}.${ext}`;
}

export async function compressGifticonImage(file: File): Promise<File> {
  if (typeof window === "undefined" || SKIP_MIME_TYPES.has(file.type)) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const needsResize = bitmap.width > MAX_WIDTH;
    if (!needsResize && file.size <= SKIP_UNDER_BYTES) {
      return file;
    }

    const scale = needsResize ? MAX_WIDTH / bitmap.width : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (webpBlob) => {
          if (webpBlob && webpBlob.type === "image/webp") {
            resolve(webpBlob);
            return;
          }
          canvas.toBlob((jpegBlob) => resolve(jpegBlob), "image/jpeg", QUALITY);
        },
        "image/webp",
        QUALITY
      );
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], replaceExtension(file.name || "gifticon", ext), {
      type: blob.type,
      lastModified: file.lastModified
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
