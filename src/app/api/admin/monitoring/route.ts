import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/auth";
import { normalizeRole, parseAdminPermissions } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function safeParseJson(str?: string | null): Record<string, any> | null {
  if (!str) return null;
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function isTaskPending(status: string) {
  return status === "TODO" || status === "PENDING" || status === "NEW" || status === "OPEN";
}

function isTaskInProgress(status: string) {
  return status === "IN_PROGRESS";
}

function isTaskInReview(status: string) {
  return status === "IN_REVIEW" || status === "READY_FOR_TESTING";
}

function isTaskCompleted(status: string) {
  return status === "COMPLETED" || status === "DONE";
}

function isTaskClosed(status: string) {
  return status === "CLOSED";
}

function isTaskOnHold(status: string) {
  return status === "BLOCKED" || status === "ON_HOLD";
}

function isTaskReopened(task: { status: string; activities?: any[] }) {
  if (task.status === "REOPENED" || task.status === "TEST_FAILED") return true;
  return (task.activities || []).some(
    (a) =>
      a.action === "REOPENED" ||
      a.action === "REOPEN_APPROVED" ||
      ((a.oldValue === "CLOSED" || a.oldValue === "COMPLETED" || a.oldValue === "DONE") &&
        a.fieldChanged === "status" &&
        a.newValue !== a.oldValue)
  );
}

function isBugOpen(status: string) {
  return status === "NEW" || status === "OPEN" || status === "ASSIGNED";
}

function isBugPending(status: string) {
  return status === "NEW" || status === "OPEN" || status === "ASSIGNED" || status === "PENDING";
}

function isBugUnderQA(status: string) {
  return status === "READY_FOR_TESTING" || status === "IN_TESTING";
}

function isBugResolved(status: string) {
  return status === "PASSED";
}

function isBugReopened(bug: { status: string; activities?: any[] }) {
  if (bug.status === "REOPENED" || bug.status === "FAILED") return true;
  return (bug.activities || []).some(
    (a) =>
      a.newValue === "REOPENED" ||
      ((a.oldValue === "CLOSED" || a.oldValue === "PASSED" || a.oldValue === "REJECTED") &&
        a.fieldChanged === "status" &&
        a.newValue !== a.oldValue)
  );
}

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

    const [users, departments, projects, tasks, bugs, qaTickets, documents, pendingLeaves] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          role: true,
          jobTitle: true,
          department: true,
          isActive: true,
          canCreateProject: true,
          accountStatus: true,
          joiningDate: true,
          createdAt: true,
          updatedAt: true,
          manager: { select: { id: true, name: true, email: true } },
          teamLead: { select: { id: true, name: true, email: true } },
          hrProfile: {
            select: {
              employeeId: true,
              designation: true,
              department: true,
              joiningDate: true,
              status: true,
            },
          },
          activities: {
            select: { createdAt: true, action: true, description: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          auditLogs: {
            select: { createdAt: true, action: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.department.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        include: {
          lead: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
          manager: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
          teamLead: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                  role: true,
                  jobTitle: true,
                  department: true,
                },
              },
            },
          },
          sprints: { select: { id: true, name: true, status: true, startDate: true, endDate: true } },
          activities: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.task.findMany({
        include: {
          project: { select: { id: true, name: true, key: true } },
          reporter: {
            select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true },
          },
          accountable: {
            select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true },
          },
          assignees: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                  role: true,
                  department: true,
                  jobTitle: true,
                },
              },
            },
          },
          comments: {
            include: {
              author: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          attachments: {
            include: {
              uploadedBy: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          activities: {
            include: {
              user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true } },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.qABug.findMany({
        include: {
          project: { select: { id: true, name: true, key: true } },
          relatedTask: { select: { id: true, taskKey: true, title: true, status: true } },
          ticket: {
            include: {
              assignedTo: {
                select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true },
              },
            },
          },
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              role: true,
              department: true,
              jobTitle: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              role: true,
              department: true,
              jobTitle: true,
            },
          },
          comments: {
            include: {
              author: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          attachments: {
            include: {
              uploadedBy: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          activities: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                  role: true,
                  department: true,
                  jobTitle: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.qATicket.findMany({
        include: {
          project: { select: { id: true, name: true, key: true } },
          assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, department: true } },
          createdBy: { select: { id: true, name: true, email: true } },
          relatedTask: { select: { id: true, taskKey: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.organizationDocument.findMany({
        include: {
          uploadedBy: {
            select: { id: true, name: true, email: true, role: true, avatarUrl: true, department: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.leave.findMany({
        where: { status: "PENDING" },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true, department: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const nowTs = Date.now();
    const enrichedTasks = tasks.map((t) => {
      const assignActivities = t.activities.filter((a) => a.action === "ASSIGNED" || a.fieldChanged === "assignees");
      const completionActivity = t.activities.find(
        (a) =>
          a.fieldChanged === "status" &&
          (a.newValue === "COMPLETED" || a.newValue === "DONE" || a.newValue === "CLOSED")
      );
      const reopened = isTaskReopened(t);
      const assignees = t.assignees.map((a) => a.user);
      const deadlineDate = t.dueDate || t.endDate || null;
      const isDone = isTaskCompleted(t.status) || isTaskClosed(t.status);
      const isOverdue = Boolean(!isDone && deadlineDate && new Date(deadlineDate).getTime() < nowTs);
      const reopenRequestedAct =
        t.status === "CLOSED"
          ? t.activities.find((a) => a.action === "REOPEN_REQUESTED")
          : null;

      return {
        id: t.id,
        taskKey: t.taskKey,
        title: t.title,
        description: t.description || "",
        projectId: t.projectId,
        projectName: t.project?.name || "Unassigned Project",
        projectKey: t.project?.key || "",
        taskType: t.taskType,
        status: t.status,
        priority: t.priority,
        progress: t.progress ?? 0,
        isDone,
        isOverdue,
        hasReopenRequest: Boolean(reopenRequestedAct),
        reopenRequestInfo: reopenRequestedAct
          ? {
              requestedBy: reopenRequestedAct.user?.name || "Team Member",
              requestedAt: reopenRequestedAct.createdAt,
              description: reopenRequestedAct.description,
            }
          : null,
        assignedBy: t.reporter
          ? {
              id: t.reporter.id,
              name: t.reporter.name,
              email: t.reporter.email,
              avatarUrl: t.reporter.avatarUrl,
              role: normalizeRole(t.reporter.role),
              department: t.reporter.department || "General",
            }
          : null,
        assignees: assignees.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          avatarUrl: u.avatarUrl,
          role: normalizeRole(u.role),
          department: u.department || "General",
          jobTitle: u.jobTitle || "",
        })),
        assignedDate: assignActivities[assignActivities.length - 1]?.createdAt || t.createdAt,
        deadline: deadlineDate,
        completionDate:
          completionActivity?.createdAt ||
          (isDone ? t.updatedAt : null),
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        reopened,
        commentsCount: t.comments.length,
        attachmentsCount: t.attachments.length,
        comments: t.comments,
        attachments: t.attachments,
        history: t.activities,
      };
    });

    const enrichedBugs = bugs.map((b) => {
      const rejectionActivity = b.activities.find(
        (a) => a.action === "QA_BUG_REJECTED" || (a.fieldChanged === "status" && a.newValue === "REJECTED")
      );
      const rejectionMeta = safeParseJson(rejectionActivity?.metadata);
      const assignActivity = b.activities.find(
        (a) => a.action === "ASSIGNED" || a.fieldChanged === "assignedTo"
      );
      const resolutionActivity = b.activities.find(
        (a) => a.fieldChanged === "status" && (a.newValue === "PASSED" || a.newValue === "CLOSED")
      );
      const qaActivity = b.activities.find(
        (a) =>
          a.action === "QA_BUG_FAILED" ||
          a.action === "QA_BUG_PASSED" ||
          a.newValue === "IN_TESTING" ||
          a.newValue === "PASSED" ||
          a.newValue === "FAILED"
      );
      const wasReopened = isBugReopened(b);
      const wasResubmittedAfterRejection = Boolean(
        rejectionActivity &&
          b.activities.some(
            (a) =>
              new Date(a.createdAt).getTime() > new Date(rejectionActivity.createdAt).getTime() &&
              a.fieldChanged === "status" &&
              a.newValue !== "REJECTED"
          )
      );

      const rejectComment = b.comments.find((c) => c.content?.includes("Bug Rejected"));
      const parsedRejectionReason =
        rejectionMeta?.rejectionReason ||
        (b.status === "REJECTED" || rejectionActivity ? b.failureReason : null) ||
        (rejectComment ? rejectComment.content.replace(/^🚫\s*\*\*Bug Rejected\*\*:\s*/i, "").trim() : null) ||
        (rejectionActivity?.description?.includes("Reason:")
          ? rejectionActivity.description.split("Reason:").slice(1).join("Reason:").trim()
          : null);

      const qaMember =
        b.ticket?.assignedTo ||
        qaActivity?.user ||
        (normalizeRole(b.createdBy?.role) === "QA" ? b.createdBy : null);

      const screenshots = b.attachments.filter((att) => {
        const ext = att.fileName?.split(".").pop()?.toLowerCase() || "";
        return (
          att.fileType?.startsWith("image/") ||
          ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif"].includes(ext)
        );
      });

      return {
        id: b.id,
        bugKey: b.bugKey,
        title: b.title,
        description: b.description,
        stepsToReproduce: b.stepsToReproduce,
        expectedResult: b.expectedResult,
        actualResult: b.actualResult,
        environment: b.environment,
        projectId: b.projectId,
        projectName: b.project?.name || "Unassigned Project",
        projectKey: b.project?.key || "",
        relatedTask: b.relatedTask,
        priority: b.priority,
        severity: b.severity,
        status: b.status,
        reportedDate: b.createdAt,
        assignedDate: assignActivity?.createdAt || (b.assignedToId ? b.createdAt : null),
        resolutionDate:
          resolutionActivity?.createdAt ||
          (b.status === "PASSED" || b.status === "CLOSED" ? b.updatedAt : null),
        updatedAt: b.updatedAt,
        reportedBy: b.createdBy
          ? {
              id: b.createdBy.id,
              name: b.createdBy.name,
              email: b.createdBy.email,
              avatarUrl: b.createdBy.avatarUrl,
              role: normalizeRole(b.createdBy.role),
              department: b.createdBy.department || "General",
              jobTitle: b.createdBy.jobTitle || "",
            }
          : null,
        assignedDeveloper: b.assignedTo
          ? {
              id: b.assignedTo.id,
              name: b.assignedTo.name,
              email: b.assignedTo.email,
              avatarUrl: b.assignedTo.avatarUrl,
              role: normalizeRole(b.assignedTo.role),
              department: b.assignedTo.department || "General",
              jobTitle: b.assignedTo.jobTitle || "",
            }
          : null,
        reporterDepartment: b.createdBy?.department || "General",
        developerDepartment: b.assignedTo?.department || "Unassigned",
        qaMember: qaMember
          ? {
              id: qaMember.id,
              name: qaMember.name,
              email: qaMember.email,
              avatarUrl: qaMember.avatarUrl,
              role: normalizeRole(qaMember.role),
              department: qaMember.department || "QA",
            }
          : null,
        rejectedBy: rejectionActivity?.user
          ? {
              id: rejectionActivity.user.id,
              name: rejectionActivity.user.name,
              email: rejectionActivity.user.email,
              avatarUrl: rejectionActivity.user.avatarUrl,
              role: normalizeRole(rejectionActivity.user.role),
              department: rejectionActivity.user.department || "General",
              jobTitle: rejectionActivity.user.jobTitle || "",
            }
          : null,
        rejectionDate: rejectionActivity?.createdAt || (b.status === "REJECTED" ? b.updatedAt : null),
        rejectionReason: parsedRejectionReason || null,
        failureReason: b.failureReason,
        wasReopened,
        wasResubmittedAfterRejection,
        commentsCount: b.comments.length,
        attachmentsCount: b.attachments.length,
        screenshotsCount: screenshots.length,
        qaComments: b.comments,
        screenshots,
        attachments: b.attachments,
        history: b.activities,
      };
    });

    const rejectedBugs = enrichedBugs.filter(
      (b) => b.status === "REJECTED" || Boolean(b.rejectedBy) || Boolean(b.rejectionDate)
    );

    // Unique department names across Department model and user profiles
    const departmentSet = new Set<string>();
    for (const d of departments) {
      if (d.isActive !== false && d.name?.trim()) departmentSet.add(d.name.trim());
    }
    for (const u of users) {
      const dept = (u.department || u.hrProfile?.department || "").trim();
      if (dept) departmentSet.add(dept);
    }
    const allDepartments = Array.from(departmentSet).sort((a, b) => a.localeCompare(b));

    // Enriched project analytics & bottlenecks
    const enrichedProjects = projects.map((p) => {
      const pTasks = enrichedTasks.filter((t) => t.projectId === p.id);
      const pBugs = enrichedBugs.filter((b) => b.projectId === p.id);
      const completedCount = pTasks.filter((t) => t.isDone).length;
      const pendingCount = pTasks.filter((t) => isTaskPending(t.status)).length;
      const inProgressCount = pTasks.filter((t) => isTaskInProgress(t.status)).length;
      const inReviewCount = pTasks.filter((t) => isTaskInReview(t.status)).length;
      const blockedCount = pTasks.filter((t) => isTaskOnHold(t.status)).length;
      const overdueCount = pTasks.filter((t) => t.isOverdue).length;
      const openBugsCount = pBugs.filter(
        (b) => b.status !== "PASSED" && b.status !== "CLOSED" && b.status !== "REJECTED"
      ).length;
      const progressPercent =
        pTasks.length > 0
          ? Math.round((completedCount / pTasks.length) * 100)
          : p.status === "COMPLETED"
            ? 100
            : 0;
      const pastEndDate = Boolean(
        p.endDate && new Date(p.endDate).getTime() < nowTs && p.status !== "COMPLETED"
      );
      const isDelayed = pastEndDate || overdueCount > 0 || blockedCount > 0;
      const bottlenecks: string[] = [];
      if (pastEndDate) bottlenecks.push("Past project deadline");
      if (overdueCount > 0) bottlenecks.push(`${overdueCount} overdue task(s)`);
      if (blockedCount > 0) bottlenecks.push(`${blockedCount} blocked task(s)`);
      if (openBugsCount >= 3) bottlenecks.push(`${openBugsCount} unresolved bugs`);

      return {
        id: p.id,
        name: p.name,
        key: p.key,
        description: p.description,
        status: p.status,
        startDate: p.startDate,
        endDate: p.endDate,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        lead: p.lead,
        manager: p.manager,
        teamLead: p.teamLead,
        members: p.members.map((m) => ({
          ...m.user,
          projectRole: m.role,
          joinedAt: m.joinedAt,
        })),
        sprints: p.sprints,
        recentActivities: p.activities,
        stats: {
          totalTasks: pTasks.length,
          completedTasks: completedCount,
          pendingTasks: pendingCount,
          inProgressTasks: inProgressCount,
          inReviewTasks: inReviewCount,
          blockedTasks: blockedCount,
          overdueTasks: overdueCount,
          totalBugs: pBugs.length,
          openBugs: openBugsCount,
          progressPercent,
        },
        isDelayed,
        bottlenecks,
      };
    });

    // Member performance analytics
    const memberStats = users.map((u) => {
      const userTasks = enrichedTasks.filter((t) => t.assignees.some((a) => a.id === u.id));
      const reportedBugs = enrichedBugs.filter((b) => b.reportedBy?.id === u.id);
      const assignedBugs = enrichedBugs.filter((b) => b.assignedDeveloper?.id === u.id);
      const userTickets = qaTickets.filter((t) => t.assignedToId === u.id);

      const pendingTasks = userTasks.filter((t) => isTaskPending(t.status)).length;
      const inProgressTasks = userTasks.filter((t) => isTaskInProgress(t.status)).length;
      const inReviewTasks = userTasks.filter((t) => isTaskInReview(t.status)).length;
      const completedTasks = userTasks.filter((t) => isTaskCompleted(t.status)).length;
      const closedTasks = userTasks.filter((t) => isTaskClosed(t.status)).length;
      const reopenedTasks = userTasks.filter((t) => t.reopened).length;
      const onHoldTasks = userTasks.filter((t) => isTaskOnHold(t.status)).length;
      const overdueTasks = userTasks.filter((t) => t.isOverdue).length;

      const bugsResolved = assignedBugs.filter((b) => isBugResolved(b.status) || b.status === "CLOSED").length;
      const bugsRejected = assignedBugs.filter((b) => b.status === "REJECTED").length +
        reportedBugs.filter((b) => b.status === "REJECTED" && b.assignedDeveloper?.id !== u.id).length;
      const bugsReopened = assignedBugs.filter((b) => b.wasReopened).length;

      const activeTaskCount = pendingTasks + inProgressTasks + inReviewTasks + onHoldTasks;
      const activeBugCount = assignedBugs.filter(
        (b) => b.status !== "PASSED" && b.status !== "CLOSED" && b.status !== "REJECTED"
      ).length;

      const latestActDate = u.activities[0]?.createdAt ? new Date(u.activities[0].createdAt).getTime() : 0;
      const latestAuditDate = u.auditLogs[0]?.createdAt ? new Date(u.auditLogs[0].createdAt).getTime() : 0;
      const lastActivity =
        latestActDate || latestAuditDate
          ? new Date(Math.max(latestActDate, latestAuditDate)).toISOString()
          : u.updatedAt;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        avatarUrl: u.avatarUrl,
        employeeId: u.hrProfile?.employeeId || `EMP-${u.id.slice(0, 4).toUpperCase()}`,
        designation: u.hrProfile?.designation || u.jobTitle || "Team Member",
        department: u.department || u.hrProfile?.department || "General",
        role: normalizeRole(u.role),
        canCreateProject: Boolean(u.canCreateProject),
        adminPermissions: adminPermMap.get(u.id) || [],
        accountStatus: u.accountStatus || (u.isActive ? "ACTIVE" : "SUSPENDED"),
        isActive: u.isActive,
        joiningDate: u.joiningDate || u.hrProfile?.joiningDate || u.createdAt,
        lastActivity,
        manager: u.manager,
        teamLead: u.teamLead,
        stats: {
          totalAssignedTasks: userTasks.length,
          pendingTasks,
          inProgressTasks,
          inReviewTasks,
          completedTasks,
          closedTasks,
          reopenedTasks,
          onHoldTasks,
          overdueTasks,
          totalBugsReported: reportedBugs.length,
          totalBugsAssigned: assignedBugs.length,
          bugsResolved,
          bugsRejected,
          bugsReopened,
          qaTicketsAssigned: userTickets.length,
          currentWorkload: activeTaskCount + activeBugCount,
        },
      };
    });

    // Department summaries
    const departmentSummaries = allDepartments.map((deptName) => {
      const deptMeta = departments.find((d) => d.name.toLowerCase() === deptName.toLowerCase());
      const deptMembers = memberStats.filter(
        (m) => (m.department || "").toLowerCase() === deptName.toLowerCase()
      );
      const deptMemberIds = new Set(deptMembers.map((m) => m.id));
      const deptTasks = enrichedTasks.filter((t) =>
        t.assignees.some((a) => deptMemberIds.has(a.id))
      );
      const deptBugs = enrichedBugs.filter(
        (b) =>
          (b.reporterDepartment || "").toLowerCase() === deptName.toLowerCase() ||
          (b.developerDepartment || "").toLowerCase() === deptName.toLowerCase()
      );

      return {
        id: deptMeta?.id || deptName,
        name: deptName,
        code: deptMeta?.code || deptName.slice(0, 4).toUpperCase(),
        description: deptMeta?.description || "",
        memberCount: deptMembers.length,
        activeMembers: deptMembers.filter((m) => m.isActive).length,
        totalTasks: deptTasks.length,
        completedTasks: deptTasks.filter((t) => t.isDone).length,
        overdueTasks: deptTasks.filter((t) => t.isOverdue).length,
        totalBugs: deptBugs.length,
        openBugs: deptBugs.filter(
          (b) => b.status !== "PASSED" && b.status !== "CLOSED" && b.status !== "REJECTED"
        ).length,
        members: deptMembers.map((m) => ({
          id: m.id,
          name: m.name,
          role: m.role,
          designation: m.designation,
          isActive: m.isActive,
          currentWorkload: m.stats.currentWorkload,
        })),
      };
    });

    // Aggregated Discussions & Comments across Tasks & Bugs
    const discussions = [
      ...enrichedTasks.flatMap((t) =>
        (t.comments || []).map((c: any) => ({
          id: c.id,
          entityType: "TASK" as const,
          entityKey: t.taskKey,
          entityTitle: t.title,
          projectId: t.projectId,
          projectName: t.projectName,
          author: c.author,
          content: c.content,
          createdAt: c.createdAt,
        }))
      ),
      ...enrichedBugs.flatMap((b) =>
        (b.qaComments || []).map((c: any) => ({
          id: c.id,
          entityType: "BUG" as const,
          entityKey: b.bugKey,
          entityTitle: b.title,
          projectId: b.projectId,
          projectName: b.projectName,
          author: c.author,
          content: c.content,
          createdAt: c.createdAt,
        }))
      ),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 120);

    // Aggregated Task & Bug Attachments
    const allAttachments = [
      ...enrichedTasks.flatMap((t) =>
        (t.attachments || []).map((att: any) => ({
          ...att,
          entityType: "TASK" as const,
          entityKey: t.taskKey,
          entityTitle: t.title,
          projectName: t.projectName,
        }))
      ),
      ...enrichedBugs.flatMap((b) =>
        (b.attachments || []).map((att: any) => ({
          ...att,
          entityType: "BUG" as const,
          entityKey: b.bugKey,
          entityTitle: b.title,
          projectName: b.projectName,
        }))
      ),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Pending Approvals
    const reopenRequests = enrichedTasks
      .filter((t) => t.hasReopenRequest)
      .map((t) => ({
        taskId: t.id,
        taskKey: t.taskKey,
        title: t.title,
        projectName: t.projectName,
        requestedBy: t.reopenRequestInfo?.requestedBy || "Team Member",
        requestedAt: t.reopenRequestInfo?.requestedAt || t.updatedAt,
        description: t.reopenRequestInfo?.description || "Reopen requested",
      }));

    const qaApprovals = enrichedBugs
      .filter((b) => b.status === "READY_FOR_TESTING")
      .map((b) => ({
        id: b.id,
        bugKey: b.bugKey,
        title: b.title,
        projectName: b.projectName,
        assignedDeveloper: b.assignedDeveloper?.name || "Unassigned",
        priority: b.priority,
        updatedAt: b.updatedAt,
      }));

    const assignedTasksList = enrichedTasks.filter((t) => t.assignees.length > 0);
    const activeProjectsCount = enrichedProjects.filter((p) => p.status === "ACTIVE").length;
    const completedProjectsCount = enrichedProjects.filter((p) => p.status === "COMPLETED").length;
    const onHoldProjectsCount = enrichedProjects.filter((p) => p.status === "ON_HOLD").length;
    const overdueTasksCount = enrichedTasks.filter((t) => t.isOverdue).length;
    const unresolvedBugsCount = enrichedBugs.filter(
      (b) => b.status !== "PASSED" && b.status !== "CLOSED" && b.status !== "REJECTED"
    ).length;

    const overviewStats = {
      totalMembers: users.length,
      totalDepartments: allDepartments.length,
      totalProjects: enrichedProjects.length,
      activeProjects: activeProjectsCount,
      completedProjects: completedProjectsCount,
      onHoldProjects: onHoldProjectsCount,
      totalTasks: enrichedTasks.length,
      totalAssignedTasks: assignedTasksList.length,
      pendingTasks: enrichedTasks.filter((t) => isTaskPending(t.status)).length,
      inProgressTasks: enrichedTasks.filter((t) => isTaskInProgress(t.status)).length,
      inReviewTasks: enrichedTasks.filter((t) => isTaskInReview(t.status)).length,
      completedTasks: enrichedTasks.filter((t) => isTaskCompleted(t.status)).length,
      closedTasks: enrichedTasks.filter((t) => isTaskClosed(t.status)).length,
      reopenedTasks: enrichedTasks.filter((t) => t.reopened).length,
      onHoldTasks: enrichedTasks.filter((t) => isTaskOnHold(t.status)).length,
      overdueTasks: overdueTasksCount,
      totalBugsReported: enrichedBugs.length,
      openBugs: enrichedBugs.filter((b) => isBugOpen(b.status)).length,
      pendingBugs: enrichedBugs.filter((b) => isBugPending(b.status)).length,
      bugsInProgress: enrichedBugs.filter((b) => b.status === "IN_PROGRESS").length,
      bugsUnderQA: enrichedBugs.filter((b) => isBugUnderQA(b.status)).length,
      resolvedBugs: enrichedBugs.filter((b) => isBugResolved(b.status)).length,
      unresolvedBugs: unresolvedBugsCount,
      closedBugs: enrichedBugs.filter((b) => b.status === "CLOSED").length,
      rejectedBugs: enrichedBugs.filter((b) => b.status === "REJECTED").length,
      reopenedBugs: enrichedBugs.filter((b) => b.wasReopened).length,
      criticalBugs: enrichedBugs.filter((b) => b.priority === "CRITICAL").length,
      highPriorityBugs: enrichedBugs.filter((b) => b.priority === "HIGH").length,
      mediumPriorityBugs: enrichedBugs.filter((b) => b.priority === "MEDIUM").length,
      lowPriorityBugs: enrichedBugs.filter((b) => b.priority === "LOW").length,
      pendingApprovalsCount: reopenRequests.length + pendingLeaves.length + qaApprovals.length,
      totalDocuments: documents.length,
      totalAttachments: allAttachments.length,
      totalDiscussions: discussions.length,
    };

    const charts = {
      projectProgress: enrichedProjects.slice(0, 10).map((p) => ({
        name: p.key || p.name.slice(0, 12),
        fullName: p.name,
        progress: p.stats.progressPercent,
        completed: p.stats.completedTasks,
        active: p.stats.inProgressTasks + p.stats.pendingTasks + p.stats.inReviewTasks,
        overdue: p.stats.overdueTasks,
      })),
      teamProductivity: memberStats
        .filter((m) => m.isActive && (m.stats.totalAssignedTasks > 0 || m.stats.totalBugsAssigned > 0))
        .slice(0, 10)
        .map((m) => ({
          name: m.name.split(" ")[0],
          fullName: m.name,
          completed: m.stats.completedTasks + m.stats.closedTasks,
          inProgress: m.stats.inProgressTasks + m.stats.inReviewTasks,
          pending: m.stats.pendingTasks + m.stats.onHoldTasks,
          overdue: m.stats.overdueTasks,
        })),
      taskDistribution: [
        { name: "Pending", value: overviewStats.pendingTasks, color: "#F59E0B" },
        { name: "In Progress", value: overviewStats.inProgressTasks, color: "#3B82F6" },
        { name: "In Review", value: overviewStats.inReviewTasks, color: "#8B5CF6" },
        { name: "Completed", value: overviewStats.completedTasks, color: "#10B981" },
        { name: "Closed", value: overviewStats.closedTasks, color: "#475569" },
        { name: "On Hold", value: overviewStats.onHoldTasks, color: "#EF4444" },
      ].filter((d) => d.value > 0),
      bugStatistics: [
        { name: "Open / New", value: overviewStats.openBugs, color: "#0284C7" },
        { name: "In Progress", value: overviewStats.bugsInProgress, color: "#3B82F6" },
        { name: "Under QA", value: overviewStats.bugsUnderQA, color: "#8B5CF6" },
        { name: "Resolved", value: overviewStats.resolvedBugs, color: "#10B981" },
        { name: "Closed", value: overviewStats.closedBugs, color: "#64748B" },
        { name: "Rejected", value: overviewStats.rejectedBugs, color: "#E11D48" },
      ].filter((d) => d.value > 0),
    };

    return NextResponse.json({
      success: true,
      data: {
        overviewStats,
        charts,
        members: memberStats,
        tasks: enrichedTasks,
        bugs: enrichedBugs,
        rejectedBugs,
        qaTickets,
        departments: allDepartments,
        departmentSummaries,
        projects: enrichedProjects,
        documents,
        attachments: allAttachments,
        discussions,
        pendingApprovals: {
          reopenRequests,
          pendingLeaves,
          qaApprovals,
        },
      },
    });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      );
    }
    if (error.message === "FORBIDDEN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Super Admin privileges required" } },
        { status: 403 }
      );
    }
    console.error("GET /api/admin/monitoring error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to load monitoring data" } },
      { status: 500 }
    );
  }
}
