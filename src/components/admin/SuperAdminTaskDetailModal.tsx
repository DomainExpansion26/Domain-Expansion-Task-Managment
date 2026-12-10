"use client";

import React from "react";
import {
  X,
  CheckSquare,
  MessageSquare,
  Paperclip,
  History,
  ExternalLink,
  Download,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { formatDate, formatDateTime, resolveStorageUrl } from "@/lib/utils";

interface SuperAdminTaskDetailModalProps {
  task: any | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SuperAdminTaskDetailModal({ task, isOpen, onClose }: SuperAdminTaskDetailModalProps) {
  if (!isOpen || !task) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleId="sa-task-detail-title"
      maxWidthClass="max-w-4xl"
      roundedClass="rounded-2xl"
    >
      {/* Sticky Header */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 text-[#FF6200] shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black text-[#FF6200]">{task.taskKey}</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase text-slate-700">
                {task.status?.replace(/_/g, " ")}
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[10px] font-bold text-[#FF6200]">
                {task.priority}
              </span>
              {task.reopened && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                  Reopened
                </span>
              )}
            </div>
            <h2 id="sa-task-detail-title" className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
              {task.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close task details"
          className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6 space-y-5 text-xs text-slate-700">
        {/* Metadata Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Project</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">{task.projectName}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Assigned By</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">{task.assignedBy?.name || "System"}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Assigned To</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">
              {task.assignees?.length > 0 ? task.assignees.map((a: any) => a.name).join(", ") : "Unassigned"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-400">Timeline</div>
            <div className="text-[10px] text-slate-700 mt-0.5">
              Assigned: <strong>{formatDate(task.assignedDate)}</strong>
            </div>
            <div className="text-[10px] text-slate-700">
              Deadline: <strong>{task.deadline ? formatDate(task.deadline) : "—"}</strong>
            </div>
            <div className="text-[10px] text-slate-700">
              Completed: <strong>{task.completionDate ? formatDateTime(task.completionDate) : "—"}</strong>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div className="text-[10px] font-mono uppercase font-bold text-slate-500">Task Description</div>
          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
            {task.description || "No description provided."}
          </p>
        </div>

        {/* Attachments */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
            <Paperclip className="w-3.5 h-3.5 text-[#FF6200]" />
            <span>Attachments ({task.attachments?.length || 0})</span>
          </div>
          {task.attachments && task.attachments.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {task.attachments.map((att: any) => {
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
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Open"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={url}
                        download={att.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-slate-400 italic text-[11px]">No attachments on this task.</div>
          )}
        </div>

        {/* Comments & Task Transition History */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
              <MessageSquare className="w-3.5 h-3.5 text-[#FF6200]" />
              <span>Comments ({task.comments?.length || 0})</span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {task.comments && task.comments.length > 0 ? (
                task.comments.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{c.author?.name || "Member"}</span>
                      <span className="text-[10px] text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">{c.content}</p>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 italic text-[11px]">No comments yet.</div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase text-slate-600">
              <History className="w-3.5 h-3.5 text-[#FF6200]" />
              <span>Task Assignment &amp; Status History ({task.history?.length || 0})</span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {task.history && task.history.length > 0 ? (
                task.history.map((act: any) => (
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
                <div className="text-slate-400 italic text-[11px]">No task history recorded.</div>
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
