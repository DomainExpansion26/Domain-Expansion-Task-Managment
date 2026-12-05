import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isSuperAdmin } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();

    if (!q || q.length < 1) {
      return NextResponse.json({
        success: true,
        data: { tasks: [], projects: [], users: [] },
      });
    }

    const isSuper = isSuperAdmin(currentUser.role);

    const projectScopeWhere: Prisma.ProjectWhereInput = isSuper
      ? {}
      : {
          OR: [
            { members: { some: { userId: currentUser.id } } },
            { leadId: currentUser.id },
            { managerId: currentUser.id },
            { teamLeadId: currentUser.id },
          ],
        };

    const taskTextMatch: Prisma.TaskWhereInput = {
      OR: [
        { taskKey: { contains: q, mode: "insensitive" } },
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    };

    const taskWhere: Prisma.TaskWhereInput = isSuper
      ? taskTextMatch
      : {
          AND: [
            taskTextMatch,
            {
              OR: [
                { project: projectScopeWhere },
                { reporterId: currentUser.id },
                { accountableId: currentUser.id },
                { assignees: { some: { userId: currentUser.id } } },
                { shares: { some: { userId: currentUser.id } } },
                { watchers: { some: { userId: currentUser.id } } },
              ],
            },
          ],
        };

    const projectTextMatch: Prisma.ProjectWhereInput = {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { key: { contains: q, mode: "insensitive" } },
      ],
    };

    const projectWhere: Prisma.ProjectWhereInput = isSuper
      ? projectTextMatch
      : { AND: [projectTextMatch, projectScopeWhere] };

    const [tasks, projects, users] = await Promise.all([
      prisma.task.findMany({
        where: taskWhere,
        include: { project: { select: { name: true, key: true } } },
        take: 8,
      }),
      prisma.project.findMany({
        where: projectWhere,
        take: 5,
      }),
      prisma.user.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { jobTitle: { contains: q, mode: "insensitive" as const } },
          ],
        },
        select: { id: true, name: true, email: true, role: true, avatarUrl: true, jobTitle: true },
        take: 5,
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        tasks,
        projects,
        users,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Search failed" } }, { status: 500 });
  }
}
