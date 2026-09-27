import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { isSuperAdmin, normalizeRole } from "@/lib/permissions";

/**
 * GET /api/admin/project-creators
 * Lists all organization members with their project creation permission status.
 */
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        department: true,
        jobTitle: true,
        canCreateProject: true,
        createdAt: true,
        _count: {
          select: {
            ledProjects: true,
            managedProjects: true,
            ledAsTeamLeadProjects: true,
            projectMembers: true,
          },
        },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });

    const formatted = users.map((u) => {
      const isSuper = isSuperAdmin(u.role);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        avatarUrl: u.avatarUrl,
        role: normalizeRole(u.role),
        department: u.department || "General",
        jobTitle: u.jobTitle || "Employee",
        canCreateProject: isSuper ? true : Boolean(u.canCreateProject),
        isSuperAdmin: isSuper,
        projectsCount: u._count.ledProjects + u._count.managedProjects,
        membershipCount: u._count.projectMembers,
        createdAt: u.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Super Admin privileges required" } },
        { status: 403 }
      );
    }
    console.error("GET /api/admin/project-creators error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to fetch project creators" } },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/project-creators
 * Grant or revoke project creation permission for a user.
 * Body: { userId: string, canCreateProject: boolean }
 */
export async function POST(request: NextRequest) {
  try {
    const currentAdmin = await requireSuperAdmin(request);
    const body = await request.json();
    const { userId, canCreateProject } = body;

    if (!userId || typeof canCreateProject !== "boolean") {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_INPUT", message: "userId and canCreateProject (boolean) are required" } },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, canCreateProject: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    if (isSuperAdmin(targetUser.role) && !canCreateProject) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_ACTION", message: "Super Admin accounts have permanent project creation privileges and cannot be revoked." } },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { canCreateProject },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        department: true,
        jobTitle: true,
        canCreateProject: true,
      },
    });

    // Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentAdmin.id,
        action: canCreateProject ? "PROJECT_CREATION_GRANTED" : "PROJECT_CREATION_REVOKED",
        entityType: "USER",
        entityId: userId,
        detailsJson: JSON.stringify({
          targetUserName: targetUser.name,
          targetUserEmail: targetUser.email,
          previousState: targetUser.canCreateProject,
          newState: canCreateProject,
          changedBy: currentAdmin.name,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedUser,
      message: canCreateProject
        ? `Project creation permission granted to ${updatedUser.name}.`
        : `Project creation permission revoked for ${updatedUser.name}.`,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Super Admin privileges required" } },
        { status: 403 }
      );
    }
    console.error("POST /api/admin/project-creators error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to update project creator permission" } },
      { status: 500 }
    );
  }
}
