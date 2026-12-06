import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminOr401 } from "@/lib/require-admin";
import {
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

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminOr401();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id },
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

  if (!customer) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ customer });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminOr401();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;

  try {
    const body = customerSchema.parse(await request.json());
    const data = normalizeCustomerInput(body);

    const customer = await prisma.customer.update({
      where: { id },
      data,
    });

    if (body.projectIds) {
      await syncCustomerProjects(customer.id, customer.name, body.projectIds);
    } else {
      await prisma.project.updateMany({
        where: { customerId: customer.id },
        data: { client: customer.name },
      });
    }

    const refreshed = await prisma.customer.findUnique({
      where: { id },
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

    return NextResponse.json({ customer: refreshed });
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

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminOr401();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;

  try {
    await prisma.customer.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    const mapped = mapPrismaApiError(error);
    return NextResponse.json(
      { error: mapped.error, code: mapped.code },
      { status: mapped.status }
    );
  }
}
