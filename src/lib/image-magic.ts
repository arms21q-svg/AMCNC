import "server-only";

const SIGNATURES: Array<{ mime: string; bytes: number[] }> = [
  { mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF....WEBP
];

/** Detect image mime from magic bytes (do not trust client Content-Type alone). */
export function detectImageMime(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 12) return null;

  for (const sig of SIGNATURES) {
    if (sig.bytes.every((b, i) => buffer[i] === b)) {
      if (sig.mime === "image/webp") {
        const tag = buffer.toString("ascii", 8, 12);
        if (tag !== "WEBP") continue;
      }
      return sig.mime;
    }
  }
  return null;
}

export function assertImageBuffer(buffer: Buffer, claimedType?: string): string {
  const detected = detectImageMime(buffer);
  if (!detected) {
    throw new Error("الملف ليس صورة صالحة (JPG/PNG/WebP/GIF)");
  }
  if (
    claimedType &&
    claimedType !== "application/octet-stream" &&
    claimedType !== detected &&
    !(claimedType === "image/jpg" && detected === "image/jpeg")
  ) {
    // Prefer detected type; soft mismatch is OK if both are images
    if (!claimedType.startsWith("image/")) {
      throw new Error("نوع الملف غير مدعوم");
    }
  }
  return detected;
}
