import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdminAccess("admin.audit.view", request);

    const { searchParams } = new URL(request.url);
    const limit = Math.min(250, Math.max(20, parseInt(searchParams.get("limit") || "150", 10) || 150));

    const logs = await prisma.auditLog.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    const formatted = logs.map((log) => {
      let parsedDetails: Record<string, any> | null = null;
      if (log.detailsJson) {
        try {
          parsedDetails = JSON.parse(log.detailsJson);
        } catch {
          parsedDetails = { raw: log.detailsJson };
        }
      }
      return {
        ...log,
        details: parsedDetails,
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted,
    });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } }, { status: 401 });
    }
    if (error.message === "FORBIDDEN") {
      return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Super Admin privileges required" } }, { status: 403 });
    }
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Failed to fetch audit logs" } }, { status: 500 });
  }
}
