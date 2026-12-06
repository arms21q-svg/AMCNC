import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyToken, type AdminPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin-token")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.id) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, email: true, name: true, role: true, active: true },
    });

    if (!user || !user.active) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name || "",
      role: user.role,
    } satisfies AdminPayload;
  } catch {
    // DB unavailable: fall back to JWT payload (proxy still needs login cookie)
    return payload;
  }
}

/** Returns admin payload or a 401 NextResponse — use with `instanceof NextResponse`. */
export async function getAdminOr401(): Promise<AdminPayload | NextResponse> {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return admin;
}
