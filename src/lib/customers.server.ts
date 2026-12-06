import "server-only";
import { prisma } from "@/lib/prisma";
import { safeDbQuery } from "@/lib/safe-db";
import type { AdminListQuery } from "@/lib/admin-query";

export type CustomerProjectSummary = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  published: boolean;
};

export type CustomerAdminRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  projectCount: number;
  orderCount: number;
  lastOrderAt: Date | null;
  latestDeliveryStatus: string | null;
  projects: CustomerProjectSummary[];
  createdAt: Date;
  updatedAt: Date;
};

function normalizeOptional(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function getCustomersAdminPaginated(query: AdminListQuery) {
  const where = query.q
    ? {
        OR: [
          { name: { contains: query.q, mode: "insensitive" as const } },
          { email: { contains: query.q, mode: "insensitive" as const } },
          { phone: { contains: query.q, mode: "insensitive" as const } },
          { address: { contains: query.q, mode: "insensitive" as const } },
          { notes: { contains: query.q, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  return safeDbQuery(
    async () => {
      const [rows, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: {
            projects: {
              select: {
                id: true,
                slug: true,
                titleAr: true,
                titleEn: true,
                published: true,
              },
              orderBy: [{ order: "asc" }, { createdAt: "desc" }],
            },
            _count: { select: { projects: true } },
          },
          orderBy: { updatedAt: "desc" },
          skip: query.skip,
          take: query.limit,
        }),
        prisma.customer.count({ where }),
      ]);

      const items: CustomerAdminRow[] = await Promise.all(
        rows.map(async (row) => {
          const email = row.email;
          if (!email) {
            return {
              id: row.id,
              name: row.name,
              email: row.email,
              phone: row.phone,
              address: row.address,
              notes: row.notes,
              projectCount: row._count.projects,
              orderCount: 0,
              lastOrderAt: null,
              latestDeliveryStatus: null,
              projects: row.projects,
              createdAt: row.createdAt,
              updatedAt: row.updatedAt,
            };
          }

          const [latest, orderCount] = await Promise.all([
            prisma.message.findFirst({
              where: { email },
              orderBy: { createdAt: "desc" },
              select: { createdAt: true, deliveryStatus: true },
            }),
            prisma.message.count({ where: { email } }),
          ]);

          return {
            id: row.id,
            name: row.name,
            email: row.email,
            phone: row.phone,
            address: row.address,
            notes: row.notes,
            projectCount: row._count.projects,
            orderCount,
            lastOrderAt: latest?.createdAt ?? null,
            latestDeliveryStatus: latest?.deliveryStatus ?? null,
            projects: row.projects,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
          };
        })
      );

      return { items, total };
    },
    { items: [] as CustomerAdminRow[], total: 0 },
    "admin-customers-paged"
  );
}

export async function listCustomersForSelect() {
  return safeDbQuery(
    () =>
      prisma.customer.findMany({
        select: { id: true, name: true, email: true, phone: true },
        orderBy: { name: "asc" },
      }),
    [],
    "admin-customers-select"
  );
}

export async function syncCustomerProjects(
  customerId: string,
  customerName: string,
  projectIds: string[]
) {
  const uniqueIds = [...new Set(projectIds.filter(Boolean))];

  await prisma.$transaction(async (tx) => {
    await tx.project.updateMany({
      where: {
        customerId,
        ...(uniqueIds.length ? { id: { notIn: uniqueIds } } : {}),
      },
      data: { customerId: null },
    });

    if (uniqueIds.length) {
      await tx.project.updateMany({
        where: { id: { in: uniqueIds } },
        data: { customerId, client: customerName },
      });
    }
  });
}

export function normalizeCustomerInput(input: {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
}) {
  return {
    name: input.name.trim(),
    email: normalizeOptional(input.email)?.toLowerCase() ?? null,
    phone: normalizeOptional(input.phone),
    address: normalizeOptional(input.address),
    notes: normalizeOptional(input.notes),
  };
}
