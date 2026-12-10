import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "No date";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "Invalid date";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getPriorityColor(priority: string) {
  switch (priority?.toUpperCase()) {
    case "CRITICAL":
      return {
        bg: "bg-red-500/15 border-red-500/30 text-red-400",
        dot: "bg-red-500",
        label: "Critical",
        icon: "🔴",
      };
    case "HIGH":
      return {
        bg: "bg-orange-500/15 border-orange-500/30 text-orange-400",
        dot: "bg-orange-500",
        label: "High",
        icon: "🟠",
      };
    case "MEDIUM":
      return {
        bg: "bg-yellow-500/15 border-yellow-500/30 text-yellow-400",
        dot: "bg-yellow-500",
        label: "Medium",
        icon: "🟡",
      };
    case "LOW":
    default:
      return {
        bg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
        dot: "bg-emerald-500",
        label: "Low",
        icon: "🟢",
      };
  }
}

export function getStatusColor(status: string) {
  switch (status?.toUpperCase()) {
    case "NEW":
      return {
        bg: "bg-sky-500/15 border-sky-500/30 text-sky-600",
        dot: "bg-sky-500",
        label: "New",
      };
    case "OPEN":
      return {
        bg: "bg-slate-500/15 border-slate-500/30 text-slate-600",
        dot: "bg-slate-400",
        label: "Open",
      };
    case "ASSIGNED":
      return {
        bg: "bg-amber-500/15 border-amber-500/30 text-amber-600",
        dot: "bg-amber-500",
        label: "Assigned",
      };
    case "TODO":
      return {
        bg: "bg-slate-500/15 border-slate-500/30 text-slate-300",
        dot: "bg-slate-400",
        label: "To Do",
      };
    case "IN_PROGRESS":
      return {
        bg: "bg-blue-500/15 border-blue-500/30 text-blue-400",
        dot: "bg-blue-500",
        label: "In Progress",
      };
    case "READY_FOR_TESTING":
      return {
        bg: "bg-purple-500/15 border-purple-500/30 text-purple-600",
        dot: "bg-purple-500",
        label: "Ready for Testing",
      };
    case "IN_TESTING":
      return {
        bg: "bg-cyan-500/15 border-cyan-500/30 text-cyan-600",
        dot: "bg-cyan-500",
        label: "In Testing",
      };
    case "IN_REVIEW":
      return {
        bg: "bg-purple-500/15 border-purple-500/30 text-purple-400",
        dot: "bg-purple-500",
        label: "In Review",
      };
    case "BLOCKED":
    case "FAILED":
      return {
        bg: "bg-rose-500/15 border-rose-500/30 text-rose-500",
        dot: "bg-rose-500",
        label: status === "FAILED" ? "Failed" : "Blocked",
      };
    case "REJECTED":
      return {
        bg: "bg-zinc-500/15 border-zinc-500/30 text-zinc-600",
        dot: "bg-zinc-500",
        label: "Rejected",
      };
    case "DONE":
    case "PASSED":
      return {
        bg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-500",
        dot: "bg-emerald-500",
        label: status === "PASSED" ? "Passed" : "Done",
      };
    case "CLOSED":
      return {
        bg: "bg-slate-500/15 border-slate-500/30 text-slate-600",
        dot: "bg-slate-500",
        label: "Closed",
      };
    default:
      return {
        bg: "bg-gray-500/15 border-gray-500/30 text-gray-300",
        dot: "bg-gray-400",
        label: status,
      };
  }
}

export function getTypeIcon(type: string) {
  switch (type?.toUpperCase()) {
    case "BUG":
      return { label: "Bug", color: "text-red-400", symbol: "🐛" };
    case "STORY":
      return { label: "Story", color: "text-emerald-400", symbol: "📖" };
    case "FEATURE":
      return { label: "Feature", color: "text-purple-400", symbol: "✨" };
    case "IMPROVEMENT":
      return { label: "Improvement", color: "text-blue-400", symbol: "⚡" };
    case "SUBTASK":
      return { label: "Subtask", color: "text-cyan-400", symbol: "↳" };
    case "TASK":
    default:
      return { label: "Task", color: "text-amber-400", symbol: "📋" };
  }
}

export function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return "??";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getAvatarGradient(name?: string | null): string {
  if (!name) return "from-slate-700 to-slate-900 avatar-grad-default";
  const colors = [
    "from-orange-500 to-amber-600 avatar-grad-0",
    "from-blue-600 to-indigo-700 avatar-grad-1",
    "from-purple-600 to-pink-600 avatar-grad-2",
    "from-emerald-600 to-teal-700 avatar-grad-3",
    "from-rose-600 to-red-700 avatar-grad-4",
    "from-cyan-600 to-blue-700 avatar-grad-5",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

export function getAvatarStyle(name?: string | null): React.CSSProperties {
  const gradients = [
    "linear-gradient(135deg, #f97316 0%, #d97706 100%)",
    "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)",
    "linear-gradient(135deg, #9333ea 0%, #db2777 100%)",
    "linear-gradient(135deg, #059669 0%, #0f766e 100%)",
    "linear-gradient(135deg, #e11d48 0%, #b91c1c 100%)",
    "linear-gradient(135deg, #0891b2 0%, #1d4ed8 100%)",
  ];
  if (!name) return { background: "linear-gradient(135deg, #475569 0%, #1e293b 100%)", color: "#FFFFFF" };
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % gradients.length;
  return { background: gradients[index], color: "#FFFFFF" };
}

/**
 * Normalizes legacy local `/uploads/...` or `http://localhost:PORT/uploads/...` URLs
 * to the relative `/api/storage/files/...` streaming route so files, images, and videos
 * work across any host/port, in production builds, and with HTTP Range streaming.
 */
export function resolveStorageUrl(url?: string | null): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const encodeRelativePath = (rel: string) =>
    rel
      .replace(/^\/+/, "")
      .split("/")
      .map((seg) => {
        try {
          return encodeURIComponent(decodeURIComponent(seg));
        } catch {
          return encodeURIComponent(seg);
        }
      })
      .join("/");

  if (trimmed.startsWith("/uploads/")) {
    return `/api/storage/files/${encodeRelativePath(trimmed.slice("/uploads/".length))}`;
  }

  try {
    const parsed = new URL(trimmed);
    const isLocalOrigin =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "0.0.0.0";
    if (isLocalOrigin && parsed.pathname.startsWith("/uploads/")) {
      return `/api/storage/files/${encodeRelativePath(parsed.pathname.slice("/uploads/".length))}`;
    }
  } catch {
    // Relative path that is not /uploads/ — return as-is
  }

  return trimmed;
}

/**
 * Safely parses a fetch Response as JSON, falling back to a readable error
 * when the server or proxy returns non-JSON (e.g. 413 Payload Too Large or 502 HTML).
 */
export async function parseApiResponse(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) {
    return res.ok
      ? { success: true }
      : { success: false, error: { message: `Request failed with status ${res.status}` } };
  }

  try {
    return JSON.parse(text);
  } catch {
    const cleanText = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
    return {
      success: false,
      error: {
        code: `HTTP_${res.status}`,
        message: cleanText || `Upload failed with HTTP ${res.status} (${res.statusText || "Server Error"})`,
      },
    };
  }
}

