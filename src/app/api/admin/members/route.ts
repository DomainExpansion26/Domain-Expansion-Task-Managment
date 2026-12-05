import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, hashPassword } from "@/lib/auth";
import { normalizeRole } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await requireSuperAdmin(request);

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
    const currentUser = await requireSuperAdmin(request);
    const { name, email, password, role, jobTitle, department, managerId, teamLeadId, employeeId, dateOfBirth, canCreateProject } = await request.json();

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
    const targetRole = normalizeRole(role || "MEMBER");

    let resolvedEmployeeId = employeeId?.trim();
    if (resolvedEmployeeId) {
      const existingEmp = await prisma.hRProfile.findUnique({ where: { employeeId: resolvedEmployeeId } });
      if (existingEmp) {
        return NextResponse.json(
          { success: false, error: { code: "EMPLOYEE_ID_EXISTS", message: "An employee with this Employee ID already exists" } },
          { status: 400 }
        );
      }
    } else {
      const existingProfiles = await prisma.hRProfile.findMany({
        select: { employeeId: true },
      });
      let maxEmpNum = 1000;
      for (const p of existingProfiles) {
        const match = /^EMP-(\d+)$/i.exec(p.employeeId || "");
        if (match) {
          const parsedNum = parseInt(match[1], 10);
          if (!isNaN(parsedNum) && parsedNum > maxEmpNum) {
            maxEmpNum = parsedNum;
          }
        }
      }
      let nextEmpNum = maxEmpNum + 1;
      resolvedEmployeeId = `EMP-${nextEmpNum}`;
      while (await prisma.hRProfile.findUnique({ where: { employeeId: resolvedEmployeeId } })) {
        nextEmpNum += 1;
        resolvedEmployeeId = `EMP-${nextEmpNum}`;
      }
    }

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
            employeeId: resolvedEmployeeId,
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
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: user,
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
