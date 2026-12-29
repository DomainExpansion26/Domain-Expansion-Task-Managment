import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAccess, hashPassword } from "@/lib/auth";
import { normalizeRole, isSuperAdmin, parseAdminPermissions, DEFAULT_ADMIN_PERMISSIONS } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    await requireAdminAccess(undefined, request);

    let adminPermMap = new Map<string, string[]>();
    try {
      const permRows = (await prisma.$queryRaw`
        SELECT id, "adminPermissions" FROM "User"
      `) as Array<{ id: string; adminPermissions: string | null }>;
      for (const r of permRows) {
        adminPermMap.set(r.id, parseAdminPermissions(r.adminPermissions));
      }
    } catch {
      adminPermMap = new Map();
    }

    const members = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        department: true,
        avatarUrl: true,
        isActive: true,
        canCreateProject: true,
        accountStatus: true,
        joiningDate: true,
        ndaAccepted: true,
        ndaAcceptedAt: true,
        ndaVersionAccepted: true,
        createdAt: true,
        managerId: true,
        manager: { select: { id: true, name: true, email: true } },
        teamLeadId: true,
        teamLead: { select: { id: true, name: true, email: true } },
        hrProfile: {
          select: {
            employeeId: true,
            status: true,
            joiningDate: true,
            dateOfBirth: true,
            phone: true,
          },
        },
        _count: {
          select: {
            assignedTasks: true,
            qaTicketsAssigned: true,
            qaBugsAssigned: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const formatted = members.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      role: normalizeRole(m.role),
      jobTitle: m.jobTitle || "Employee",
      department: m.department || "General",
      avatarUrl: m.avatarUrl,
      isActive: m.isActive,
      canCreateProject: Boolean(m.canCreateProject),
      accountStatus: m.accountStatus || (m.isActive ? "ACTIVE" : "INACTIVE"),
      joiningDate: m.joiningDate || m.hrProfile?.joiningDate || m.createdAt,
      ndaAccepted: m.ndaAccepted ?? false,
      ndaAcceptedAt: m.ndaAcceptedAt || null,
      ndaVersionAccepted: m.ndaVersionAccepted || null,
      manager: m.manager,
      managerId: m.managerId,
      teamLead: m.teamLead,
      teamLeadId: m.teamLeadId,
      hrmsStatus: m.hrProfile?.status || (m.isActive ? "ACTIVE" : "INACTIVE"),
      employeeId: m.hrProfile?.employeeId || "EMP-" + m.id.substring(0, 4).toUpperCase(),
      assignedTasksCount: m._count.assignedTasks,
      qaTicketsCount: m._count.qaTicketsAssigned,
      qaBugsCount: m._count.qaBugsAssigned,
      adminPermissions: adminPermMap.get(m.id) || [],
    }));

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
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Failed to fetch members" } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await requireAdminAccess("admin.members.manage", request);
    const { name, email, password, role, jobTitle, department, managerId, teamLeadId, employeeId, dateOfBirth, canCreateProject, adminPermissions } = await request.json();

    const targetRole = normalizeRole(role || "MEMBER");
    if (!isSuperAdmin(currentUser) && (targetRole === "SUPER_ADMIN" || targetRole === "ADMIN" || targetRole === "HR_ADMIN" || adminPermissions)) {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Only Super Admins can create Admin / Super Admin accounts or grant Admin permissions" } },
        { status: 403 }
      );
    }

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_INPUT", message: "Name, email, and password are required" } },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: { code: "USER_EXISTS", message: "A user with this email address already exists" } },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    const userCount = await prisma.user.count();

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        role: targetRole,
        jobTitle: jobTitle?.trim() || null,
        department: department?.trim() || null,
        managerId: managerId || null,
        teamLeadId: teamLeadId || null,
        avatarUrl: null,
        isActive: true,
        canCreateProject: Boolean(canCreateProject),
        hrProfile: {
          create: {
            employeeId: employeeId?.trim() || `EMP-${1000 + userCount + 1}`,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
            designation: jobTitle?.trim() || null,
            department: department?.trim() || null,
            status: "ACTIVE",
          },
        },
        notificationPref: {
          create: {
            emailTaskAssigned: true,
            emailTaskUpdated: true,
            emailMention: true,
            emailComment: true,
            emailDueDate: true,
            emailOverdue: true,
            inAppTaskAssigned: true,
            inAppTaskUpdated: true,
            inAppMention: true,
            inAppComment: true,
            inAppDueDate: true,
            inAppOverdue: true,
          },
        },
      },
      include: {
        hrProfile: true,
        manager: true,
        teamLead: true,
      },
    });

    const grantedAdminPerms =
      targetRole === "ADMIN"
        ? Array.isArray(adminPermissions) && adminPermissions.length > 0
          ? adminPermissions
          : DEFAULT_ADMIN_PERMISSIONS
        : [];

    if (grantedAdminPerms.length > 0) {
      try {
        await prisma.$executeRaw`
          UPDATE "User" SET "adminPermissions" = ${JSON.stringify(grantedAdminPerms)} WHERE id = ${user.id}
        `;
      } catch {}
    }

    // Record audit log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: "MEMBER_CREATED",
        entityType: "USER",
        entityId: user.id,
        detailsJson: JSON.stringify({
          createdUser: user.name,
          email: user.email,
          role: user.role,
          managerId: user.managerId,
          teamLeadId: user.teamLeadId,
          adminPermissions: grantedAdminPerms,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: { ...user, adminPermissions: grantedAdminPerms },
      message: `Member ${user.name} created successfully with role ${user.role}`,
    });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } }, { status: 401 });
    }
    if (error.message === "FORBIDDEN") {
      return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Super Admin privileges required" } }, { status: 403 });
    }
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Failed to create member" } }, { status: 500 });
  }
}
