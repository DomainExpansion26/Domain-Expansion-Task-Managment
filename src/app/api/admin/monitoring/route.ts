import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { normalizeRole } from "@/lib/permissions";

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
    await requireSuperAdmin(request);

    const [users, departments, projects, tasks, bugs, qaTickets] = await Promise.all([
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
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        select: { id: true, name: true, key: true, status: true },
        orderBy: { name: "asc" },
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
    ]);

    const enrichedTasks = tasks.map((t) => {
      const assignActivities = t.activities.filter((a) => a.action === "ASSIGNED" || a.fieldChanged === "assignees");
      const completionActivity = t.activities.find(
        (a) =>
          a.fieldChanged === "status" &&
          (a.newValue === "COMPLETED" || a.newValue === "DONE" || a.newValue === "CLOSED")
      );
      const reopened = isTaskReopened(t);
      const assignees = t.assignees.map((a) => a.user);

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
        deadline: t.dueDate || t.endDate || null,
        completionDate:
          completionActivity?.createdAt ||
          (isTaskCompleted(t.status) || isTaskClosed(t.status) ? t.updatedAt : null),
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
      if (d.name?.trim()) departmentSet.add(d.name.trim());
    }
    for (const u of users) {
      const dept = (u.department || u.hrProfile?.department || "").trim();
      if (dept) departmentSet.add(dept);
    }
    const allDepartments = Array.from(departmentSet).sort((a, b) => a.localeCompare(b));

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

    const assignedTasksList = enrichedTasks.filter((t) => t.assignees.length > 0);
    const overviewStats = {
      totalMembers: users.length,
      totalDepartments: allDepartments.length,
      totalAssignedTasks: assignedTasksList.length,
      pendingTasks: enrichedTasks.filter((t) => isTaskPending(t.status)).length,
      inProgressTasks: enrichedTasks.filter((t) => isTaskInProgress(t.status)).length,
      inReviewTasks: enrichedTasks.filter((t) => isTaskInReview(t.status)).length,
      completedTasks: enrichedTasks.filter((t) => isTaskCompleted(t.status)).length,
      closedTasks: enrichedTasks.filter((t) => isTaskClosed(t.status)).length,
      reopenedTasks: enrichedTasks.filter((t) => t.reopened).length,
      onHoldTasks: enrichedTasks.filter((t) => isTaskOnHold(t.status)).length,
      totalBugsReported: enrichedBugs.length,
      openBugs: enrichedBugs.filter((b) => isBugOpen(b.status)).length,
      pendingBugs: enrichedBugs.filter((b) => isBugPending(b.status)).length,
      bugsInProgress: enrichedBugs.filter((b) => b.status === "IN_PROGRESS").length,
      bugsUnderQA: enrichedBugs.filter((b) => isBugUnderQA(b.status)).length,
      resolvedBugs: enrichedBugs.filter((b) => isBugResolved(b.status)).length,
      closedBugs: enrichedBugs.filter((b) => b.status === "CLOSED").length,
      rejectedBugs: enrichedBugs.filter((b) => b.status === "REJECTED").length,
      reopenedBugs: enrichedBugs.filter((b) => b.wasReopened).length,
      criticalBugs: enrichedBugs.filter((b) => b.priority === "CRITICAL").length,
      highPriorityBugs: enrichedBugs.filter((b) => b.priority === "HIGH").length,
      mediumPriorityBugs: enrichedBugs.filter((b) => b.priority === "MEDIUM").length,
      lowPriorityBugs: enrichedBugs.filter((b) => b.priority === "LOW").length,
    };

    return NextResponse.json({
      success: true,
      data: {
        overviewStats,
        members: memberStats,
        tasks: enrichedTasks,
        bugs: enrichedBugs,
        rejectedBugs,
        qaTickets,
        departments: allDepartments,
        projects,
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
