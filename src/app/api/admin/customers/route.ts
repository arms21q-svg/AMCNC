import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminOr401 } from "@/lib/require-admin";
import { buildListMeta, parseAdminListQuery } from "@/lib/admin-query";
import {
  getCustomersAdminPaginated,
  listCustomersForSelect,
  normalizeCustomerInput,
  syncCustomerProjects,
} from "@/lib/customers.server";
import { mapPrismaApiError } from "@/lib/prisma-errors";

const optionalEmail = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? null : value),
  z.string().email().nullable().optional()
);

const customerSchema = z.object({
  name: z.string().min(1).max(200),
  email: optionalEmail,
  phone: z.string().max(50).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  projectIds: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest) {
  const admin = await getAdminOr401();
  if (admin instanceof NextResponse) return admin;

  if (request.nextUrl.searchParams.get("select") === "1") {
    const customers = await listCustomersForSelect();
    return NextResponse.json({ customers });
  }

  const query = parseAdminListQuery(request.nextUrl.searchParams);
  const { items, total } = await getCustomersAdminPaginated(query);

  return NextResponse.json({
    customers: items,
    meta: buildListMeta(total, query.page, query.limit),
  });
}

export async function POST(request: NextRequest) {
  const admin = await getAdminOr401();
  if (admin instanceof NextResponse) return admin;

  try {
    const body = customerSchema.parse(await request.json());
    const data = normalizeCustomerInput(body);

    const customer = await prisma.customer.create({
      data,
      include: {
        projects: {
          select: {
            id: true,
            slug: true,
            titleAr: true,
            titleEn: true,
            published: true,
          },
        },
        _count: { select: { projects: true } },
      },
    });

    if (body.projectIds?.length) {
      await syncCustomerProjects(customer.id, customer.name, body.projectIds);
    }

    const refreshed = await prisma.customer.findUnique({
      where: { id: customer.id },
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
    });

    return NextResponse.json({ customer: refreshed }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed" }, { status: 400 });
    }
    const mapped = mapPrismaApiError(error);
    return NextResponse.json(
      { error: mapped.error, code: mapped.code },
      { status: mapped.status }
    );
  }
}
