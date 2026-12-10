import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isSuperAdmin, isManager, isTeamLead } from "@/lib/permissions";
import { deleteFileFromStorage } from "@/lib/storage";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_INPUT", message: "Attachment ID is required" } },
        { status: 400 }
      );
    }

    const attachment = await prisma.attachment.findUnique({
      where: { id },
      include: {
        task: { select: { reporterId: true } },
        bug: { select: { createdById: true } },
      },
    });

    if (!attachment) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Attachment not found" } },
        { status: 404 }
      );
    }

    const canManage = isSuperAdmin(currentUser) || isManager(currentUser) || isTeamLead(currentUser.role);
    const isOwner = attachment.uploadedById === currentUser.id;
    const isParentCreator =
      attachment.task?.reporterId === currentUser.id || attachment.bug?.createdById === currentUser.id;

    if (!canManage && !isOwner && !isParentCreator) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Only the uploader, task/bug creator, Team Lead, Manager, or Super Admin can delete this file",
          },
        },
        { status: 403 }
      );
    }

    await prisma.attachment.delete({
      where: { id },
    });

    await deleteFileFromStorage({ fileUrl: attachment.fileUrl });

    return NextResponse.json({
      success: true,
      message: `Attachment '${attachment.fileName}' deleted successfully`,
    });
  } catch (error: any) {
    console.error("Delete attachment error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to delete attachment" } },
      { status: 500 }
    );
  }
}
