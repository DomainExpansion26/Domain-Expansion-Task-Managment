"use client";

import React from "react";
import {
  X,
  Bug,
  User,
  ShieldAlert,
  Clock,
  MessageSquare,
  Paperclip,
  Image as ImageIcon,
  History,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ExternalLink,
  Download,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { formatDateTime, getInitials, getAvatarGradient, resolveStorageUrl } from "@/lib/utils";

interface SuperAdminBugDetailModalProps {
  bug: any | null;
  isOpen: boolean;
  onClose: () => void;
}

function getBugBadgeClass(status?: string) {
  switch (status) {
    case "NEW":
      return "bg-sky-50 border-sky-200 text-sky-700";
    case "OPEN":
      return "bg-slate-100 border-slate-200 text-slate-700";
    case "ASSIGNED":
      return "bg-amber-50 border-amber-200 text-amber-700";
    case "IN_PROGRESS":
      return "bg-blue-50 border-blue-200 text-blue-700";
    case "READY_FOR_TESTING":
      return "bg-purple-50 border-purple-200 text-purple-700";
    case "IN_TESTING":
      return "bg-cyan-50 border-cyan-200 text-cyan-700";
    case "PASSED":
      return "bg-emerald-50 border-emerald-200 text-emerald-700";
    case "FAILED":
      return "bg-red-50 border-red-200 text-red-700";
    case "REJECTED":
      return "bg-rose-50 border-rose-300 text-rose-700";
    case "CLOSED":
      return "bg-slate-200 border-slate-300 text-slate-700";
    default:
      return "bg-slate-100 border-slate-200 text-slate-700";
  }
}

function AvatarBadge({ user, size = "w-9 h-9" }: { user: any; size?: string }) {
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.name || "User"}
        className={`${size} rounded-xl object-cover border border-slate-200 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${size} rounded-xl bg-gradient-to-tr ${getAvatarGradient(
        user?.name
      )} text-xs font-bold text-white flex items-center justify-center shrink-0 uppercase`}
    >
      {getInitials(user?.name)}
    </div>
  );
}

export function SuperAdminBugDetailModal({ bug, isOpen, onClose }: SuperAdminBugDetailModalProps) {
  if (!isOpen || !bug) return null;

  const isRejected = bug.status === "REJECTED" || Boolean(bug.rejectedBy) || Boolean(bug.rejectionDate);

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleId="sa-bug-detail-title"
      maxWidthClass="max-w-4xl"
      roundedClass="rounded-2xl"
    >
      {/* Sticky Header */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 shrink-0">
            <Bug className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black text-red-600">{bug.bugKey}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border uppercase ${getBugBadgeClass(
                  bug.status
                )}`}
              >
                {bug.status?.replace(/_/g, " ")}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                {bug.priority}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-600">
                {bug.severity}
              </span>
              {bug.wasResubmittedAfterRejection && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                  Resubmitted After Rejection
                </span>
              )}
            </div>
            <h2 id="sa-bug-detail-title" className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
              {bug.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close bug details"
          className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Independently Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6 space-y-5 text-xs text-slate-700">
        {/* Rejection Accountability Panel (Highlighted when bug was rejected) */}
        {isRejected && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* A. Bug Reporter Information */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
                <User className="w-3.5 h-3.5 text-[#FF6200]" />
                <span>A. Bug Reporter Information</span>
              </div>
              <div className="flex items-center gap-3">
                <AvatarBadge user={bug.reportedBy} size="w-11 h-11" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 text-sm truncate">
                    {bug.reportedBy?.name || "Unknown Reporter"}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {bug.reportedBy?.role?.replace(/_/g, " ") || "Member"} &bull; {bug.reporterDepartment || "General"}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    Reported: {formatDateTime(bug.reportedDate)}
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">Original Bug Description</div>
                <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{bug.description}</p>
              </div>
            </div>

            {/* B. Bug Rejection Information */}
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-rose-700">
                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>B. Bug Rejection Information</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border border-rose-200 text-[10px] font-bold text-rose-700">
                  {bug.wasResubmittedAfterRejection
                    ? "Reopened / Resubmitted"
                    : bug.wasReopened
                      ? "Reopened"
                      : "Not Reopened"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <AvatarBadge user={bug.rejectedBy} size="w-11 h-11" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 text-sm truncate">
                    {bug.rejectedBy?.name || "Not Recorded"}
                  </div>
                  <div className="text-[11px] text-rose-700 font-medium">
                    {bug.rejectedBy?.role?.replace(/_/g, " ") || "Reviewer"} &bull;{" "}
                    {bug.rejectedBy?.department || "General"}
                  </div>
                  <div className="text-[10px] font-mono text-rose-600 mt-0.5">
                    Rejected At: {bug.rejectionDate ? formatDateTime(bug.rejectionDate) : "—"}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-rose-200">
                <div className="text-[10px] font-mono uppercase text-rose-500 mb-1">Exact Rejection Reason</div>
                <p className="text-xs text-slate-900 font-medium whitespace-pre-wrap leading-relaxed">
                  {bug.rejectionReason || bug.failureReason || "No explicit rejection reason recorded."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* General Bug Info Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Reported By</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">{bug.reportedBy?.name || "Unknown"}</div>
            <div className="text-[10px] text-slate-500 truncate">{bug.reporterDepartment || "General"}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Assigned Developer</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">
              {bug.assignedDeveloper?.name || "Unassigned"}
            </div>
            <div className="text-[10px] text-slate-500 truncate">{bug.developerDepartment || "Unassigned"}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">QA Member</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">{bug.qaMember?.name || "—"}</div>
            <div className="text-[10px] text-slate-500 truncate">
              {bug.projectName} {bug.relatedTask?.taskKey ? `• ${bug.relatedTask.taskKey}` : ""}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Key Dates</div>
            <div className="text-[10px] text-slate-700 mt-0.5">
              Reported: <span className="font-semibold">{formatDateTime(bug.reportedDate)}</span>
            </div>
            <div className="text-[10px] text-slate-700">
              Assigned:{" "}
              <span className="font-semibold">{bug.assignedDate ? formatDateTime(bug.assignedDate) : "—"}</span>
            </div>
            <div className="text-[10px] text-slate-700">
              Resolved:{" "}
              <span className="font-semibold">{bug.resolutionDate ? formatDateTime(bug.resolutionDate) : "—"}</span>
            </div>
          </div>
        </div>

        {/* Description & Reproduction Details (if not already shown in Reporter panel) */}
        {!isRejected && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-[11px] font-mono uppercase font-bold text-slate-500">Bug Description</div>
            <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{bug.description}</p>
          </div>
        )}

        {(bug.stepsToReproduce || bug.expectedResult || bug.actualResult) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {bug.stepsToReproduce && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-mono uppercase text-slate-500 mb-1">Steps to Reproduce</div>
                <pre className="text-[11px] text-slate-800 whitespace-pre-wrap font-mono">
                  {bug.stepsToReproduce}
                </pre>
              </div>
            )}
            {bug.expectedResult && (
              <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200">
                <div className="text-[10px] font-mono uppercase text-emerald-700 mb-1">Expected Result</div>
                <p className="text-xs text-slate-800 whitespace-pre-wrap">{bug.expectedResult}</p>
              </div>
            )}
            {bug.actualResult && (
              <div className="p-3.5 rounded-xl bg-red-50/50 border border-red-200">
                <div className="text-[10px] font-mono uppercase text-red-700 mb-1">Actual Result</div>
                <p className="text-xs text-slate-800 whitespace-pre-wrap">{bug.actualResult}</p>
              </div>
            )}
          </div>
        )}

        {/* Screenshots & Attachments */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
            <Paperclip className="w-3.5 h-3.5 text-[#FF6200]" />
            <span>
              Screenshots ({bug.screenshots?.length || 0}) &amp; Attachments ({bug.attachments?.length || 0})
            </span>
          </div>

          {bug.screenshots && bug.screenshots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {bug.screenshots.map((shot: any) => {
                const url = resolveStorageUrl(shot.fileUrl);
                return (
                  <a
                    key={shot.id}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden hover:border-[#FF6200] transition-colors"
                  >
                    <img src={url} alt={shot.fileName} className="w-full h-28 object-cover" />
                    <div className="px-2.5 py-1.5 text-[10px] font-medium text-slate-700 truncate bg-white border-t border-slate-200">
                      {shot.fileName}
                    </div>
                  </a>
                );
              })}
            </div>
          )}

          {bug.attachments && bug.attachments.length > 0 ? (
            <div className="space-y-1.5">
              {bug.attachments.map((att: any) => {
                const url = resolveStorageUrl(att.fileUrl);
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{att.fileName}</div>
                      <div className="text-[10px] text-slate-500">
                        {(att.fileSize / 1024).toFixed(1)} KB &bull; {att.uploadedBy?.name || "Member"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Open attachment"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={url}
                        download={att.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Download attachment"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-slate-400 italic text-[11px]">No attachments uploaded on this bug.</div>
          )}
        </div>

        {/* QA Comments & Activity History */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
              <MessageSquare className="w-3.5 h-3.5 text-[#FF6200]" />
              <span>QA &amp; Review Comments ({bug.qaComments?.length || 0})</span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {bug.qaComments && bug.qaComments.length > 0 ? (
                bug.qaComments.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {c.author?.name || "Member"}{" "}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({c.author?.role?.replace(/_/g, " ")})
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">{c.content}</p>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 italic text-[11px]">No comments recorded.</div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
              <History className="w-3.5 h-3.5 text-[#FF6200]" />
              <span>Status &amp; Assignment History ({bug.history?.length || 0})</span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {bug.history && bug.history.length > 0 ? (
                bug.history.map((act: any) => (
                  <div key={act.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{act.user?.name || "System"}</span>
                      <span className="text-[10px] text-slate-400">{formatDateTime(act.createdAt)}</span>
                    </div>
                    <p className="text-slate-700">{act.description}</p>
                    {act.oldValue && act.newValue && (
                      <div className="text-[10px] font-mono text-slate-500">
                        {act.oldValue} &rarr; <strong className="text-slate-800">{act.newValue}</strong>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-slate-400 italic text-[11px]">No activity history recorded.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
        >
          Close
        </button>
      </div>
    </ModalShell>
  );
}
