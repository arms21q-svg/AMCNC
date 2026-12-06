import "server-only";
import { prisma } from "@/lib/prisma";
import { computeImageHash } from "@/lib/image-similarity";
import { invalidateImageSearchIndex } from "@/lib/image-search-index.server";
import { validateImageFile } from "@/lib/image-upload";
import { assertImageBuffer } from "@/lib/image-magic";
import { deleteStoredImage, uploadImageBuffer } from "@/lib/storage.server";

export interface SavedImageRow {
  id: string;
  url: string;
  altAr: string | null;
  altEn: string | null;
  order: number;
  isCover: boolean;
  imageHash: string | null;
  projectId: string | null;
  createdAt: Date;
  project?: {
    id: string;
    slug: string;
    titleAr: string;
    titleEn: string;
  } | null;
}

export async function saveUploadedImage(
  buffer: Buffer,
  originalName: string,
  contentType: string,
  options?: {
    folder?: string;
    altAr?: string;
    altEn?: string;
    projectId?: string | null;
    isCover?: boolean;
    order?: number;
  }
): Promise<SavedImageRow> {
  let uploadedUrl: string | null = null;

  try {
    const detectedType = assertImageBuffer(buffer, contentType);
    uploadedUrl = await uploadImageBuffer(
      buffer,
      originalName,
      detectedType,
      options?.folder || "library"
    );
    const imageHash = await computeImageHash(buffer);

    const image = await prisma.image.create({
      data: {
        url: uploadedUrl,
        imageHash,
        altAr: options?.altAr,
        altEn: options?.altEn,
        projectId: options?.projectId ?? null,
        isCover: options?.isCover ?? false,
        order: options?.order ?? 0,
      },
      include: {
        project: {
          select: { id: true, slug: true, titleAr: true, titleEn: true },
        },
      },
    });
    invalidateImageSearchIndex();
    return image;
  } catch (error) {
    if (uploadedUrl) {
      await deleteStoredImage(uploadedUrl).catch(() => undefined);
    }
    throw error;
  }
}

export function validateUploadFile(file: File): string | null {
  return validateImageFile(file);
}

import type { AdminListQuery } from "@/lib/admin-query";

export async function listLibraryImagesPaginated(query: AdminListQuery) {
  const where = query.q
    ? {
        OR: [
          { url: { contains: query.q, mode: "insensitive" as const } },
          { altAr: { contains: query.q, mode: "insensitive" as const } },
          { altEn: { contains: query.q, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [items, total] = await Promise.all([
    prisma.image.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: query.skip,
      take: query.limit,
      include: {
        project: {
          select: { id: true, slug: true, titleAr: true, titleEn: true },
        },
      },
    }),
    prisma.image.count({ where }),
  ]);

  return { items, total };
}

export async function listLibraryImages(): Promise<SavedImageRow[]> {
  return prisma.image.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      project: {
        select: { id: true, slug: true, titleAr: true, titleEn: true },
      },
    },
  });
}

export async function deleteLibraryImage(id: string): Promise<void> {
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) throw new Error("Not found");

  const otherRefs = await prisma.image.count({
    where: { url: image.url, id: { not: id } },
  });

  await prisma.image.delete({ where: { id } });
  // Only remove storage object when no other DB rows share the URL
  if (otherRefs === 0) {
    await deleteStoredImage(image.url).catch(() => undefined);
  }
  invalidateImageSearchIndex();
}

export async function getImageById(id: string) {
  return prisma.image.findUnique({
    where: { id },
    include: {
      project: {
        select: { slug: true, titleAr: true, titleEn: true },
      },
    },
  });
}
