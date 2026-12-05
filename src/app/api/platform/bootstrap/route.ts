import { NextRequest, NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { ROLE_PERMISSIONS, normalizeRole, normalizeProjectRole } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      );
    }

    const normalizedRole = normalizeRole(currentUser.role);
    const permissions = ROLE_PERMISSIONS[normalizedRole] || [];
    const isSuper = currentUser.role === "SUPER_ADMIN";

    // Task query filter: superadmins see all tasks; others see tasks they lead, manage, report, assigned to, or their team members
    const taskWhere: any = {};
    if (!isSuper) {
      taskWhere.OR = [
        { project: { members: { some: { userId: currentUser.id } } } },
        { project: { leadId: currentUser.id } },
        { project: { managerId: currentUser.id } },
        { project: { teamLeadId: currentUser.id } },
        { assignees: { some: { userId: currentUser.id } } },
        { reporterId: currentUser.id },
        { accountableId: currentUser.id },
        { shares: { some: { userId: currentUser.id } } },
        { assignees: { some: { user: { OR: [{ managerId: currentUser.id }, { teamLeadId: currentUser.id }] } } } },
        { reporter: { OR: [{ managerId: currentUser.id }, { teamLeadId: currentUser.id }] } },
      ];
    }

    // Projects query filter
    const projectWhere: any = {};
    if (!isSuper) {
      projectWhere.OR = [
        { leadId: currentUser.id },
        { managerId: currentUser.id },
        { teamLeadId: currentUser.id },
        { members: { some: { userId: currentUser.id } } },
      ];
    }

    // Fetch all core workspace data in parallel with single roundtrip
    const [tasks, projects, users, sprints, notifications, unreadCount] = await Promise.all([
      // 1. Tasks
      withDbRetry(() =>
        prisma.task.findMany({
          where: taskWhere,
          include: {
            project: {
              select: {
                id: true,
                name: true,
                key: true,
                leadId: true,
                lead: { select: { id: true, name: true, email: true, avatarUrl: true } },
                teamLeadId: true,
                teamLead: { select: { id: true, name: true, email: true, avatarUrl: true } },
                managerId: true,
                manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
              },
            },
            assignees: {
              include: {
                user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true } },
              },
            },
            reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
            sprint: { select: { id: true, name: true, status: true } },
            subtasks: {
              include: { assignee: { select: { id: true, name: true } } },
            },
            _count: { select: { comments: true, attachments: true } },
          },
          orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          take: 500,
        })
      ),

      // 2. Projects
      withDbRetry(() =>
        prisma.project.findMany({
          where: projectWhere,
          include: {
            lead: { select: { id: true, name: true, email: true, avatarUrl: true } },
            teamLead: { select: { id: true, name: true, email: true, avatarUrl: true } },
            manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    jobTitle: true,
                    department: true,
                    avatarUrl: true,
                  },
                },
              },
            },
            tasks: {
              select: { id: true, status: true, priority: true, dueDate: true },
            },
            sprints: {
              select: { id: true, name: true, status: true },
            },
            _count: {
              select: {
                tasks: true,
                members: true,
                sprints: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      ),

      // 3. Users (active directory)
      withDbRetry(() =>
        prisma.user.findMany({
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            jobTitle: true,
            department: true,
            avatarUrl: true,
            isActive: true,
            createdAt: true,
            managerId: true,
            manager: { select: { id: true, name: true, email: true, role: true } },
            teamLeadId: true,
            teamLead: { select: { id: true, name: true, email: true, role: true } },
            hrProfile: {
              select: {
                employeeId: true,
                status: true,
                joiningDate: true,
                phone: true,
              },
            },
          },
          orderBy: { name: "asc" },
        })
      ),

      // 4. Sprints
      withDbRetry(() =>
        prisma.sprint.findMany({
          include: {
            project: { select: { id: true, name: true, key: true } },
            _count: { select: { tasks: true } },
          },
          orderBy: { startDate: "desc" },
        })
      ),

      // 5. Notifications
      withDbRetry(() =>
        prisma.notification.findMany({
          where: { userId: currentUser.id },
          orderBy: { createdAt: "desc" },
          take: 40,
        })
      ),

      // 6. Unread count
      withDbRetry(() =>
        prisma.notification.count({
          where: { userId: currentUser.id, isRead: false },
        })
      ),
    ]);

    const taskIds = tasks.map((t) => t.id);
    let allWatchers: any[] = [];
    let allShares: any[] = [];

    if (taskIds.length > 0) {
      const [watcherRows, shareRows] = await withDbRetry(() =>
        Promise.all([
          prisma.taskWatcher.findMany({
            where: { taskId: { in: taskIds } },
            include: {
              user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
            },
          }),
          prisma.taskShare.findMany({
            where: { taskId: { in: taskIds } },
            include: {
              user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
              sharedBy: { select: { name: true } },
            },
          }),
        ])
      );

      allWatchers = watcherRows.map((w) => ({
        id: w.id,
        taskId: w.taskId,
        userId: w.userId,
        name: w.user.name,
        email: w.user.email,
        avatarUrl: w.user.avatarUrl,
        role: w.user.role,
      }));

      allShares = shareRows.map((s) => ({
        id: s.id,
        taskId: s.taskId,
        userId: s.userId,
        name: s.user.name,
        email: s.user.email,
        avatarUrl: s.user.avatarUrl,
        role: s.user.role,
        sharedByName: s.sharedBy.name,
      }));
    }

    // Format tasks cleanly
    const formattedTasks = tasks.map((t) => {
      const taskWatchers = allWatchers.filter((w) => w.taskId === t.id);
      const taskShares = allShares.filter((s) => s.taskId === t.id);

      return {
        id: t.id,
        taskKey: t.taskKey,
        title: t.title,
        description: t.description,
        acceptanceCriteria: t.acceptanceCriteria,
        taskType: t.taskType,
        status: t.status,
        priority: t.priority,
        projectId: t.projectId,
        project: t.project,
        sprintId: t.sprintId,
        sprint: t.sprint,
        startDate: (t as any).startDate,
        endDate: (t as any).endDate,
        dueDate: t.dueDate,
        estimatedHours: t.estimatedHours,
        loggedHours: t.loggedHours,
        progress: (t as any).progress ?? 0,
        category: (t as any).category,
        version: (t as any).version,
        accountableId: (t as any).accountableId,
        position: t.position,
        reporter: t.reporter,
        assignees: t.assignees.map((a) => a.user),
        watchers: taskWatchers,
        isWatching: taskWatchers.some((w) => w.userId === currentUser.id),
        shares: taskShares,
        subtasks: t.subtasks,
        commentsCount: t._count.comments,
        attachmentsCount: t._count.attachments,
        watchersCount: taskWatchers.length,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      };
    });

    // Format projects cleanly with stats and member roles
    const userGlobalRole = (currentUser.role || "").toUpperCase();
    const formattedProjects = projects.map((p) => {
      const total = p.tasks?.length || p._count?.tasks || 0;
      const done = p.tasks ? p.tasks.filter((t: any) => t.status === "DONE" || t.status === "COMPLETED" || t.status === "CLOSED").length : 0;
      const inProgress = p.tasks ? p.tasks.filter((t: any) => t.status === "IN_PROGRESS").length : 0;
      const blocked = p.tasks ? p.tasks.filter((t: any) => t.status === "BLOCKED").length : 0;
      const progressPercent = total > 0 ? Math.round((done / total) * 100) : 0;

      const myMembership = p.members.find((m: any) => m.user?.id === currentUser.id || m.userId === currentUser.id);
      const myProjRole = myMembership ? normalizeProjectRole(myMembership.role) : (isSuper ? "PROJECT_MANAGER" : null);

      let canManageMembers = false;
      if (
        isSuper ||
        userGlobalRole === "MANAGER" ||
        userGlobalRole === "PROJECT_MANAGER" ||
        userGlobalRole === "TEAM_LEAD" ||
        p.managerId === currentUser.id ||
        p.leadId === currentUser.id ||
        p.teamLeadId === currentUser.id ||
        myProjRole === "PROJECT_MANAGER" ||
        myProjRole === "TEAM_LEAD"
      ) {
        canManageMembers = true;
      }

      return {
        id: p.id,
        name: p.name,
        key: p.key,
        description: p.description,
        status: p.status,
        startDate: p.startDate,
        endDate: p.endDate,
        lead: p.lead,
        manager: p.manager,
        teamLead: p.teamLead,
        canManageMembers,
        myProjectRole: myProjRole,
        members: p.members.map((m: any) => ({
          ...m.user,
          globalRole: m.user.role,
          projectRole: normalizeProjectRole(m.role),
          joinedAt: m.joinedAt,
        })),
        sprints: p.sprints || [],
        stats: {
          totalTasks: total,
          completedTasks: done,
          inProgressTasks: inProgress,
          blockedTasks: blocked,
          progressPercent,
        },
        createdAt: p.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        user: currentUser,
        permissions,
        tasks: formattedTasks,
        projects: formattedProjects,
        users,
        sprints,
        notifications,
        unreadCount,
      },
    });
  } catch (error: any) {
    console.error("Bootstrap API error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to bootstrap workspace" } },
      { status: 500 }
    );
  }
}
