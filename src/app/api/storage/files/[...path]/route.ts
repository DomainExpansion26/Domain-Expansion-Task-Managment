import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { getUploadRoots, inferMimeType } from "@/lib/storage";

export const dynamic = "force-dynamic";

function resolveExistingFile(segments: string[]): string | null {
  if (!segments || segments.length === 0) return null;

  // Reject any traversal or invalid path segments
  for (const rawSeg of segments) {
    let seg: string;
    try {
      seg = decodeURIComponent(rawSeg);
    } catch {
      return null;
    }
    if (!seg || seg === "." || seg === ".." || seg.includes("/") || seg.includes("\\") || seg.includes("\0")) {
      return null;
    }
  }

  const decodedSegments = segments.map((s) => decodeURIComponent(s));
  const roots = getUploadRoots();

  for (const root of roots) {
    const resolved = path.resolve(root, ...decodedSegments);
    if (!resolved.startsWith(root + path.sep)) {
      continue;
    }
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved;
    }
  }

  return null;
}

function nodeStreamToWebStream(stream: fs.ReadStream): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("data", (chunk: Buffer | string) => {
        const bytes = typeof chunk === "string" ? Buffer.from(chunk) : new Uint8Array(chunk);
        controller.enqueue(bytes);
      });
      stream.on("end", () => {
        controller.close();
      });
      stream.on("error", (err) => {
        controller.error(err);
      });
    },
    cancel() {
      stream.destroy();
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      );
    }

    const { path: pathSegments } = await params;
    const filePath = resolveExistingFile(pathSegments);
    if (!filePath) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "File not found" } },
        { status: 404 }
      );
    }

    const stat = fs.statSync(filePath);
    const totalSize = stat.size;
    const fileName = path.basename(filePath);
    const contentType = inferMimeType(fileName);
    const safeDispositionName = fileName.replace(/["\r\n]/g, "_");

    const baseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Disposition": `inline; filename="${safeDispositionName}"`,
      "X-Frame-Options": "SAMEORIGIN",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    };

    const rangeHeader = request.headers.get("range");
    if (rangeHeader && totalSize > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;

      if (isNaN(start) || isNaN(end) || start > end || start >= totalSize) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const chunkSize = end - start + 1;
      const stream = fs.createReadStream(filePath, { start, end });

      return new NextResponse(nodeStreamToWebStream(stream), {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Content-Length": chunkSize.toString(),
        },
      });
    }

    if (totalSize === 0) {
      return new NextResponse(new Uint8Array(0), {
        status: 200,
        headers: {
          ...baseHeaders,
          "Content-Length": "0",
        },
      });
    }

    const stream = fs.createReadStream(filePath);
    return new NextResponse(nodeStreamToWebStream(stream), {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": totalSize.toString(),
      },
    });
  } catch (error: any) {
    console.error("File serve error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to read file" } },
      { status: 500 }
    );
  }
}
