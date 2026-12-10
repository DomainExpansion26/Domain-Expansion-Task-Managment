import fs from "fs";
import os from "os";
import path from "path";
import { supabaseAdmin, isSupabaseConfigured } from "./supabase";

export interface UploadedFileInfo {
  fileName: string;
  storagePath: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  // Images
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
  // Videos
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogv: "video/ogg",
  avi: "video/x-msvideo",
  mkv: "video/x-matroska",
  wmv: "video/x-ms-wmv",
  flv: "video/x-flv",
  "3gp": "video/3gpp",
  // Audio
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  // Documents & Text
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  log: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  markdown: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  har: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "application/javascript; charset=utf-8",
  ts: "text/plain; charset=utf-8",
  tsx: "text/plain; charset=utf-8",
  jsx: "text/plain; charset=utf-8",
  py: "text/plain; charset=utf-8",
  sql: "text/plain; charset=utf-8",
  yaml: "text/yaml; charset=utf-8",
  yml: "text/yaml; charset=utf-8",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
  rar: "application/vnd.rar",
  gz: "application/gzip",
  tar: "application/x-tar",
  "7z": "application/x-7z-compressed",
};

export function inferMimeType(fileName: string, providedType?: string | null): string {
  const cleanProvided = (providedType || "").trim();
  if (cleanProvided && cleanProvided !== "application/octet-stream") {
    return cleanProvided;
  }
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXTENSION[ext] || cleanProvided || "application/octet-stream";
}

export function sanitizeFolderPath(folder = "general"): string {
  const segments = folder
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.trim().replace(/[^a-zA-Z0-9._-]/g, "_"))
    .filter((seg) => seg.length > 0 && seg !== "." && seg !== "..");
  return segments.length > 0 ? segments.join("/") : "general";
}

export function getUploadRoots(): string[] {
  const roots: string[] = [];
  if (process.env.UPLOAD_DIR) {
    roots.push(path.resolve(process.env.UPLOAD_DIR));
  }
  roots.push(path.resolve(process.cwd(), "public", "uploads"));
  roots.push(path.resolve(os.tmpdir(), "domain-expansion-uploads"));
  return Array.from(new Set(roots));
}

// Shared across Next.js dev route bundles so unreachable Supabase storage fails over instantly
const globalForStorage = globalThis as unknown as { __dxSupabaseUnavailableUntil?: number };

/**
 * Storage Helper
 * Supports Supabase Storage buckets with automatic local filesystem fallback and streaming URLs.
 */
export async function uploadFileToStorage(
  file: any,
  originalName: string,
  contentType: string,
  folder = "general"
): Promise<UploadedFileInfo> {
  const cleanFolder = sanitizeFolderPath(folder);
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_") || "upload";
  const timestamp = Date.now();
  const uniqueFileName = `${timestamp}-${sanitizedName}`;
  const uniqueKey = `${cleanFolder}/${uniqueFileName}`;
  const resolvedContentType = inferMimeType(originalName, contentType);

  let buffer: Buffer;
  let fileSize = 0;

  if (Buffer.isBuffer(file)) {
    buffer = file;
    fileSize = buffer.length;
  } else if (file && typeof file.arrayBuffer === "function") {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
    fileSize = typeof file.size === "number" && file.size > 0 ? file.size : buffer.length;
  } else {
    buffer = Buffer.from(file || "");
    fileSize = buffer.length;
  }

  // 1. Try Supabase Storage if configured and not in network-error cooldown
  if (isSupabaseConfigured && supabaseAdmin && Date.now() >= (globalForStorage.__dxSupabaseUnavailableUntil || 0)) {
    try {
      const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "domain-expansion-assets";
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      let result: any;
      try {
        result = await Promise.race([
          supabaseAdmin.storage.from(bucketName).upload(uniqueKey, buffer, {
            contentType: resolvedContentType,
            upsert: true,
          }),
          new Promise<any>((resolve) =>
            setTimeout(
              () => resolve({ data: null, error: { message: "Supabase upload timed out, using local fallback" } }),
              30000
            )
          ),
        ]);
      } finally {
        clearTimeout(timeoutId);
      }

      const { data, error } = result || {};

      if (!error && data) {
        const { data: urlData } = supabaseAdmin.storage.from(bucketName).getPublicUrl(uniqueKey);

        return {
          fileName: originalName,
          storagePath: `${bucketName}/${uniqueKey}`,
          fileUrl: urlData.publicUrl,
          fileSize,
          fileType: resolvedContentType,
        };
      } else if (error) {
        const msg = String(error.message || "");
        if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|timed out/i.test(msg)) {
          globalForStorage.__dxSupabaseUnavailableUntil = Date.now() + 5 * 60 * 1000;
        }
        console.warn("Supabase upload returned error, falling back to local storage:", msg);
      }
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
        globalForStorage.__dxSupabaseUnavailableUntil = Date.now() + 5 * 60 * 1000;
      }
      console.warn("Supabase storage exception, fallback to local:", msg);
    }
  }

  // 2. Fallback to writable local storage root (supports public/uploads and /tmp fallback on read-only FS)
  const roots = getUploadRoots();
  let writeError: any = null;

  for (const root of roots) {
    try {
      const uploadDir = path.join(root, cleanFolder);
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const localFilePath = path.join(uploadDir, uniqueFileName);
      fs.writeFileSync(localFilePath, buffer);

      const encodedUrlPath = uniqueKey
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/");

      return {
        fileName: originalName,
        storagePath: `uploads/${uniqueKey}`,
        fileUrl: `/api/storage/files/${encodedUrlPath}`,
        fileSize,
        fileType: resolvedContentType,
      };
    } catch (err: any) {
      writeError = err;
    }
  }

  throw new Error(writeError?.message || "Failed to write uploaded file to storage");
}

function extractRelativeUploadSegments(storagePath?: string | null, fileUrl?: string | null): string[] | null {
  const candidates: string[] = [];

  if (storagePath && storagePath.trim()) {
    const clean = storagePath.trim().replace(/^\/+/, "");
    if (clean.startsWith("uploads/")) {
      candidates.push(clean.slice("uploads/".length));
    }
  }

  if (fileUrl && fileUrl.trim()) {
    const trimmed = fileUrl.trim();
    if (trimmed.startsWith("/api/storage/files/")) {
      candidates.push(trimmed.slice("/api/storage/files/".length));
    } else if (trimmed.startsWith("/uploads/")) {
      candidates.push(trimmed.slice("/uploads/".length));
    } else {
      try {
        const parsed = new URL(trimmed);
        if (parsed.pathname.startsWith("/api/storage/files/")) {
          candidates.push(parsed.pathname.slice("/api/storage/files/".length));
        } else if (parsed.pathname.startsWith("/uploads/")) {
          candidates.push(parsed.pathname.slice("/uploads/".length));
        }
      } catch {
        // Not an absolute URL
      }
    }
  }

  for (const raw of candidates) {
    const segments = raw
      .split("/")
      .filter(Boolean)
      .map((seg) => {
        try {
          return decodeURIComponent(seg);
        } catch {
          return seg;
        }
      });

    if (
      segments.length > 0 &&
      segments.every((seg) => seg !== "." && seg !== ".." && !seg.includes("\\") && !seg.includes("\0"))
    ) {
      return segments;
    }
  }

  return null;
}

/**
 * Best-effort physical file cleanup from local upload roots or Supabase Storage.
 * Never throws so database deletion still succeeds if the physical file is already gone.
 */
export async function deleteFileFromStorage(params: {
  storagePath?: string | null;
  fileUrl?: string | null;
}): Promise<void> {
  const { storagePath, fileUrl } = params;

  // 1. Delete local file if present in any configured upload root
  const segments = extractRelativeUploadSegments(storagePath, fileUrl);
  if (segments) {
    for (const root of getUploadRoots()) {
      try {
        const resolved = path.resolve(root, ...segments);
        if (resolved.startsWith(root + path.sep) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          fs.unlinkSync(resolved);
        }
      } catch (err: any) {
        console.warn("Local file cleanup notice:", err?.message);
      }
    }
  }

  // 2. Delete from Supabase Storage if path points to a bucket object and Supabase is reachable
  if (
    isSupabaseConfigured &&
    supabaseAdmin &&
    Date.now() >= (globalForStorage.__dxSupabaseUnavailableUntil || 0) &&
    storagePath &&
    !storagePath.startsWith("uploads/")
  ) {
    try {
      const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "domain-expansion-assets";
      const prefix = `${bucketName}/`;
      const objectKey = storagePath.startsWith(prefix) ? storagePath.slice(prefix.length) : storagePath;
      if (objectKey) {
        await supabaseAdmin.storage.from(bucketName).remove([objectKey]);
      }
    } catch (err: any) {
      console.warn("Supabase file cleanup notice:", err?.message);
    }
  }
}
