"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Bug,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MessageSquare,
  Activity as ActivityIcon,
  Paperclip,
  Sparkles,
  Send,
  User,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Copy,
  Check,
  Tag,
  Play,
  Edit2,
  Trash2,
  Upload,
  File,
  Download,
  Terminal,
  RotateCcw,
} from "lucide-react";
import { getPriorityColor, getStatusColor, formatDateTime, getInitials, getAvatarGradient, parseApiResponse, resolveStorageUrl } from "@/lib/utils";
import { isSuperAdmin, isManager, isTeamLead } from "@/lib/permissions";
import { QABugFailModal } from "@/components/modals/QABugFailModal";
import { ConfirmActionModal } from "@/components/modals/ConfirmActionModal";
import { ModalShell } from "@/components/modals/ModalShell";

interface BugDetailModalProps {
  bugKey: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectTask?: (taskKey: string) => void;
  onBugUpdated?: () => void;
  users: any[];
  currentUser: any;
}

export function BugDetailModal({
  bugKey,
  isOpen,
  onClose,
  onSelectTask,
  onBugUpdated,
  users,
  currentUser,
}: BugDetailModalProps) {
  const [bug, setBug] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ACTIVITY" | "COMMENTS" | "ATTACHMENTS">("ACTIVITY");
  const [newComment, setNewComment] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [isSavingCommentEdit, setIsSavingCommentEdit] = useState(false);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingDeleteAtt, setPendingDeleteAtt] = useState<{ id: string; fileName: string } | null>(null);
  const [isDeletingAtt, setIsDeletingAtt] = useState(false);
  const [isFailModalOpen, setIsFailModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectComment, setRejectComment] = useState("");
  const [isSubmittingReject, setIsSubmittingReject] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement> | File[]) => {
    let filesToUpload: File[] = [];
    if (Array.isArray(e)) {
      filesToUpload = e;
    } else if (e.target.files) {
      filesToUpload = Array.from(e.target.files);
    }

    if (filesToUpload.length === 0 || !bug) return;

    setIsUploadingFiles(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      filesToUpload.forEach((file) => formData.append("files", file));
      formData.append("bugId", bug.id);
      if (bug.projectId) formData.append("projectId", bug.projectId);
      if (bug.relatedTaskId) formData.append("taskId", bug.relatedTaskId);

      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: formData,
      });
      const json = await parseApiResponse(res);
      if (res.ok && json.success) {
        const uploadedList = Array.isArray(json.attachments)
          ? json.attachments
          : json.data
            ? [json.data]
            : [];
        if (uploadedList.length > 0) {
          setBug((prev: any) => {
            if (!prev) return prev;
            const existingIds = new Set((prev.attachments || []).map((a: any) => a.id));
            const newItems = uploadedList.filter((a: any) => !existingIds.has(a.id));
            return {
              ...prev,
              attachments: [...newItems, ...(prev.attachments || [])],
            };
          });
        }
        fetchBugDetails(false);
        if (onBugUpdated) onBugUpdated();
      } else {
        setUploadError(json.error?.message || "Failed to upload file(s)");
      }
    } catch (err: any) {
      setUploadError(err.message || "File upload failed");
    } finally {
      setIsUploadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const fetchBugDetails = async (showLoader = true) => {
    if (!bugKey) return;
    if (showLoader) setLoading(true);
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}`);
      const json = await res.json();
      if (json.success) {
        setBug(json.data);
      }
    } catch (err) {
      console.error("Failed to load bug details:", err);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && bugKey) {
      fetchBugDetails();
    }
  }, [isOpen, bugKey]);

  const handleRejectConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim() || isSubmittingReject) return;
    setIsSubmittingReject(true);
    try {
      await handleUpdateBug({
        status: "REJECTED",
        rejectionReason: rejectReason.trim(),
        rejectionComment: rejectComment.trim() || undefined,
      });
      setIsRejectModalOpen(false);
      setRejectReason("");
      setRejectComment("");
    } finally {
      setIsSubmittingReject(false);
    }
  };

  if (!isOpen) return null;

  const handleUpdateBug = async (fields: Record<string, any>) => {
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const json = await res.json();
      if (json.success) {
        setBug(json.data);
        if (onBugUpdated) onBugUpdated();
      }
    } catch (err) {
      console.error("Failed to update bug:", err);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        setNewComment("");
        fetchBugDetails();
        if (onBugUpdated) onBugUpdated();
      }
    } catch (err) {
      console.error("Failed to add comment:", err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleSaveEditComment = async (commentId: string) => {
    if (!editingCommentText.trim()) return;
    setIsSavingCommentEdit(true);
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, content: editingCommentText.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingCommentId(null);
        setEditingCommentText("");
        fetchBugDetails();
        if (onBugUpdated) onBugUpdated();
      }
    } catch (err) {
      console.error("Failed to update comment:", err);
    } finally {
      setIsSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}/comments?commentId=${commentId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        fetchBugDetails();
        if (onBugUpdated) onBugUpdated();
      }
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  // Handle Delete Attachment
  const handleDeleteAttachment = (attachmentId: string, fileName: string) => {
    setUploadError(null);
    setPendingDeleteAtt({ id: attachmentId, fileName });
  };

  const confirmDeleteAttachment = async () => {
    if (!pendingDeleteAtt || isDeletingAtt) return;
    const { id: attachmentId } = pendingDeleteAtt;
    setIsDeletingAtt(true);
    setUploadError(null);

    try {
      const res = await fetch(`/api/storage/attachments/${attachmentId}`, {
        method: "DELETE",
      });
      const json = await parseApiResponse(res);
      if (res.ok && json.success) {
        setBug((prev: any) =>
          prev
            ? {
                ...prev,
                attachments: (prev.attachments || []).filter((a: any) => a.id !== attachmentId),
              }
            : prev
        );
        setPendingDeleteAtt(null);
        fetchBugDetails(false);
        if (onBugUpdated) onBugUpdated();
      } else {
        setUploadError(json.error?.message || "Failed to delete attachment");
        setPendingDeleteAtt(null);
      }
    } catch (err: any) {
      console.error("Delete attachment error:", err);
      setUploadError(err?.message || "Failed to delete attachment");
      setPendingDeleteAtt(null);
    } finally {
      setIsDeletingAtt(false);
    }
  };

  // Handle Delete Bug
  const [isDeletingBug, setIsDeletingBug] = useState(false);
  const handleDeleteBug = async () => {
    if (!confirm(`Are you sure you want to permanently delete defect ${bugKey}: "${bug?.title}"? This cannot be undone.`)) return;

    setIsDeletingBug(true);
    try {
      const res = await fetch(`/api/qa/bugs/${bugKey}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        onClose();
        if (onBugUpdated) onBugUpdated();
      } else {
        alert(json.error?.message || "Failed to delete defect");
      }
    } catch (err) {
      console.error("Failed to delete defect:", err);
      alert("Failed to delete defect due to network error.");
    } finally {
      setIsDeletingBug(false);
    }
  };

  const handleFailConfirm = async (data: { failureReason: string; actualResult?: string; failureComment?: string }) => {
    await handleUpdateBug({
      status: "FAILED",
      failureReason: data.failureReason,
      actualResult: data.actualResult,
      failureComment: data.failureComment,
    });
  };

  // Mention autocomplete filter
  const matchingUsers = mentionQuery !== null
    ? users.filter((u) => u.name.toLowerCase().includes(mentionQuery.toLowerCase()))
    : [];

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNewComment(val);
    const lastAtPos = val.lastIndexOf("@");
    if (lastAtPos !== -1 && lastAtPos === val.length - 1) {
      setMentionQuery("");
    } else if (lastAtPos !== -1) {
      const textAfterAt = val.substring(lastAtPos + 1);
      if (!textAfterAt.includes(" ") && textAfterAt.length <= 15) {
        setMentionQuery(textAfterAt);
      } else {
        setMentionQuery(null);
      }
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (userName: string) => {
    const lastAtPos = newComment.lastIndexOf("@");
    if (lastAtPos !== -1) {
      const before = newComment.substring(0, lastAtPos);
      setNewComment(`${before}@${userName} `);
      setMentionQuery(null);
    }
  };

  const copyBugKey = () => {
    navigator.clipboard.writeText(`${window.location.origin}/qa?bug=${bug?.bugKey || bugKey}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getBugStatusBadge = (status: string) => {
    switch (status) {
      case "NEW":
        return "bg-sky-50 border-sky-200 text-sky-700";
      case "FAILED":
        return "bg-red-50 border-red-200 text-red-600";
      case "PASSED":
        return "bg-emerald-50 border-emerald-200 text-emerald-700";
      case "READY_FOR_TESTING":
        return "bg-purple-50 border-purple-200 text-purple-700 animate-pulse";
      case "IN_TESTING":
        return "bg-cyan-50 border-cyan-200 text-cyan-700";
      case "IN_PROGRESS":
        return "bg-blue-50 border-blue-200 text-blue-700";
      case "ASSIGNED":
        return "bg-amber-50 border-amber-200 text-amber-700";
      case "REJECTED":
        return "bg-rose-50 border-rose-300 text-rose-700";
      case "CLOSED":
        return "bg-slate-100 border-slate-200 text-slate-600";
      default:
        return "bg-slate-100 border-slate-200 text-slate-600";
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleId="bug-detail-modal-title"
      maxWidthClass="max-w-5xl"
      roundedClass="rounded-2xl"
      className="h-[90vh] supports-[height:100dvh]:h-[90dvh]"
    >
      {/* Top Header Bar */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-600 flex-shrink-0">
            <Bug className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-black text-red-600 tracking-wider">
                {bug?.bugKey || bugKey}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider bg-red-50 border-red-200 text-red-600">
                Bug
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${getBugStatusBadge(
                  bug?.status || "NEW"
                )}`}
              >
                {bug?.status?.replace(/_/g, " ")}
              </span>
              {bug?.priority && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityColor(bug.priority)}`}>
                  {bug.priority}
                </span>
              )}
            </div>
            <h1 id="bug-detail-modal-title" className="text-base sm:text-lg font-bold text-slate-900 truncate mt-0.5">
              {bug?.title || "Loading defect details..."}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={copyBugKey}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            title="Copy Bug Link"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Share"}</span>
          </button>

          {/* Delete Defect Button */}
          {(currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "MANAGER" || currentUser?.role === "QA" || bug?.createdById === currentUser?.id) && (
            <button
              type="button"
              disabled={isDeletingBug}
              onClick={handleDeleteBug}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-600 transition-all cursor-pointer disabled:opacity-50"
              title="Permanently delete this defect"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeletingBug ? "Deleting..." : "Delete"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close defect details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Workflow Action Command Strip */}
      <div className="shrink-0 px-4 sm:px-6 py-2.5 border-b border-slate-200 bg-slate-100/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Workflow Actions:</span>
            {/* Developer Actions */}
            {(bug?.status === "NEW" || bug?.status === "OPEN" || bug?.status === "ASSIGNED") && (
              <button
                onClick={() => handleUpdateBug({ status: "IN_PROGRESS" })}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Working</span>
              </button>
            )}

            {(bug?.status === "NEW" || bug?.status === "OPEN" || bug?.status === "ASSIGNED" || bug?.status === "IN_PROGRESS") && (
              <button
                onClick={() => handleUpdateBug({ status: "READY_FOR_TESTING" })}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ready for Testing</span>
              </button>
            )}

            {/* QA Testing Actions */}
            {bug?.status === "READY_FOR_TESTING" && (
              <button
                onClick={() => handleUpdateBug({ status: "IN_TESTING" })}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Start Testing</span>
              </button>
            )}

            {(bug?.status === "READY_FOR_TESTING" || bug?.status === "IN_TESTING") && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleUpdateBug({ status: "PASSED" })}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Pass Bug</span>
                </button>
                <button
                  onClick={() => setIsFailModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md shadow-red-600/20 transition-all cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Fail Bug</span>
                </button>
              </div>
            )}

            {(bug?.status === "FAILED" || bug?.status === "REJECTED") && (
              <button
                onClick={() => handleUpdateBug({ status: "IN_PROGRESS" })}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen / Fix Defect</span>
              </button>
            )}

            {bug?.status && bug.status !== "REJECTED" && bug.status !== "CLOSED" && bug.status !== "PASSED" && (
              <button
                onClick={() => setIsRejectModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            )}

            {bug?.status && bug.status !== "CLOSED" && (
              <button
                onClick={() => handleUpdateBug({ status: "CLOSED" })}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#888898]">Status:</span>
            <select
              value={bug?.status || "NEW"}
              onChange={(e) => {
                const next = e.target.value;
                if (next === "REJECTED") {
                  setIsRejectModalOpen(true);
                } else {
                  handleUpdateBug({ status: next });
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-[#222] border border-[#333] text-xs text-white focus:outline-none"
            >
              <option value="NEW">New</option>
              <option value="OPEN">Open</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="READY_FOR_TESTING">Ready for Testing</option>
              <option value="IN_TESTING">In Testing</option>
              <option value="FAILED">Failed</option>
              <option value="PASSED">Passed</option>
              <option value="REJECTED">Rejected</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>

      {/* Main Content Split Panel */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        {/* Left Main Scrollable Area */}
        <div className="flex-1 min-h-0 md:overflow-y-auto p-4 sm:p-6 space-y-6 md:border-r border-slate-200">
            {/* Related Task Breadcrumb / Card */}
            {bug?.relatedTask && (
              <div
                onClick={() => {
                  if (onSelectTask) {
                    onSelectTask(bug.relatedTask.taskKey);
                    onClose();
                  }
                }}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF6200]/50 transition-all cursor-pointer group shadow-xs"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Parent Task Link</span>
                    <span className="px-2 py-0.5 rounded bg-[#FF6200]/10 text-[#FF6200] font-mono font-bold">
                      {bug.relatedTask.taskKey}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[#FF6200] group-hover:underline text-[11px] font-bold">
                    <span>Open Task Detail</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1 group-hover:text-[#FF6200] transition-colors">
                  {bug.relatedTask.title}
                </div>
              </div>
            )}

            {/* QA Failure Alert Banner (If Failed) */}
            {bug?.status === "FAILED" && bug?.failureReason && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2">
                <div className="flex items-center gap-2 text-red-700 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  <span>QA Defect Verification Failed</span>
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  <strong>Reason:</strong> {bug.failureReason}
                </div>
                {bug.actualResult && (
                  <div className="text-xs text-red-800 font-mono bg-red-100/70 p-2.5 rounded-xl border border-red-200">
                    <strong>Observed Result:</strong> {bug.actualResult}
                  </div>
                )}
              </div>
            )}

            {/* Defect Description */}
            <div>
              <h3 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">
                Description & Summary
              </h3>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                {bug?.description || "No detailed description provided."}
              </div>
            </div>

            {/* Reproduction Steps */}
            {bug?.stepsToReproduce && (
              <div>
                <h3 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Steps to Reproduce
                </h3>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {bug.stepsToReproduce}
                </div>
              </div>
            )}

            {/* Expected vs Actual Comparison */}
            {(bug?.expectedResult || bug?.actualResult) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-mono font-bold text-emerald-600 uppercase mb-1">
                    Expected Result
                  </div>
                  <div className="text-xs text-slate-700">{bug.expectedResult || "Not specified"}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-mono font-bold text-red-600 uppercase mb-1">
                    Actual Result
                  </div>
                  <div className="text-xs text-slate-700">{bug.actualResult || "Not specified"}</div>
                </div>
              </div>
            )}

            {/* Bottom Tabs: Activity & Comments */}
            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center gap-4 border-b border-slate-200 pb-2 text-xs">
                <button
                  onClick={() => setActiveTab("ACTIVITY")}
                  className={`flex items-center gap-2 pb-2 font-bold transition-colors ${activeTab === "ACTIVITY"
                    ? "text-[#FF6200] border-b-2 border-[#FF6200]"
                    : "text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <ActivityIcon className="w-4 h-4" />
                  <span>Activity Timeline ({bug?.activities?.length || 0})</span>
                </button>
                <button
                  onClick={() => setActiveTab("COMMENTS")}
                  className={`flex items-center gap-2 pb-2 font-bold transition-colors ${activeTab === "COMMENTS"
                    ? "text-[#FF6200] border-b-2 border-[#FF6200]"
                    : "text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Comments ({bug?.comments?.length || 0})</span>
                </button>
                <button
                  onClick={() => setActiveTab("ATTACHMENTS")}
                  className={`flex items-center gap-2 pb-2 font-bold transition-colors ${activeTab === "ATTACHMENTS"
                    ? "text-[#FF6200] border-b-2 border-[#FF6200]"
                    : "text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Files &amp; Attachments ({bug?.attachments?.length || 0})</span>
                </button>
              </div>

              {/* Tab: Activity Timeline */}
              {activeTab === "ACTIVITY" && (
                <div className="pt-4 space-y-3">
                  {bug?.activities?.length === 0 ? (
                    <div className="text-xs text-slate-400 py-6 text-center">No activity entries yet.</div>
                  ) : (
                    bug?.activities?.map((act: any) => (
                      <div key={act.id} className="flex items-start gap-3 text-xs">
                        <div
                          className={`w-6 h-6 rounded-full bg-gradient-to-tr ${getAvatarGradient(
                            act.user?.name
                          )} text-[10px] font-bold text-white flex items-center justify-center flex-shrink-0 mt-0.5`}
                        >
                          {getInitials(act.user?.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-slate-700">
                            <span className="font-bold text-slate-900">{act.user?.name || "System"}</span>{" "}
                            <span>{act.description}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {formatDateTime(act.createdAt)}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Comments */}
              {activeTab === "COMMENTS" && (
                <div className="pt-4 space-y-4">
                  <div className="space-y-3">
                    {bug?.comments?.map((c: any) => {
                      const isAuthor = c.authorId === currentUser?.id || currentUser?.role === "SUPER_ADMIN";
                      const isEditing = editingCommentId === c.id;
                      const isEdited = c.updatedAt && new Date(c.updatedAt).getTime() - new Date(c.createdAt).getTime() > 1000;

                      return (
                        <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 group">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-6 h-6 rounded-full bg-gradient-to-tr ${getAvatarGradient(
                                  c.author?.name
                                )} text-[10px] font-bold text-white flex items-center justify-center`}
                              >
                                {getInitials(c.author?.name)}
                              </div>
                              <span className="font-bold text-slate-800">{c.author?.name}</span>
                              <span className="text-[10px] text-slate-500">{c.author?.role?.replace("_", " ")}</span>
                              <span className="text-[10px] text-slate-500">&bull; {formatDateTime(c.createdAt)}</span>
                              {isEdited && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 text-[#FF6200] font-mono">
                                  (edited)
                                </span>
                              )}
                            </div>

                            {isAuthor && !isEditing && (
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(c.id);
                                    setEditingCommentText(c.content || "");
                                  }}
                                  className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-[#FF6200]"
                                  title="Edit comment"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-500"
                                  title="Delete comment"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="pl-8 space-y-2 pt-1">
                              <textarea
                                rows={2}
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                                className="w-full p-2 text-xs text-slate-900 bg-white border border-[#FF6200] rounded-xl focus:outline-none resize-y"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isSavingCommentEdit || !editingCommentText.trim()}
                                  onClick={() => handleSaveEditComment(c.id)}
                                  className="px-3 py-1 rounded-lg bg-[#FF6200] hover:bg-[#e05600] text-white font-bold text-xs disabled:opacity-50"
                                >
                                  {isSavingCommentEdit ? "Saving..." : "Save"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditingCommentText("");
                                  }}
                                  className="px-3 py-1 rounded-lg bg-slate-200 text-slate-600 text-xs font-semibold hover:text-slate-900"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs text-slate-700 whitespace-pre-wrap pl-8">
                              {c.content}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Comment Input */}
                  <form onSubmit={handleAddComment} className="relative pt-2">
                    {mentionQuery !== null && matchingUsers.length > 0 && (
                      <div className="absolute bottom-full mb-2 left-0 w-64 bg-white border border-slate-200 rounded-xl shadow-2xl p-1 z-30 space-y-0.5">
                        <div className="px-2.5 py-1 text-[10px] font-mono text-slate-500 uppercase">Mention Member</div>
                        {matchingUsers.slice(0, 5).map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => insertMention(u.name)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left text-xs text-slate-800"
                          >
                            <div className="w-5 h-5 rounded-full bg-[#FF6200] text-[9px] font-bold text-white flex items-center justify-center">
                              {getInitials(u.name)}
                            </div>
                            <span className="font-semibold">{u.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <textarea
                        rows={2}
                        value={newComment}
                        onChange={handleCommentChange}
                        placeholder="Write a comment or mention someone with @Name..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs placeholder-slate-400 focus:border-[#FF6200] focus:ring-1 focus:ring-[#FF6200] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingComment || !newComment.trim()}
                        className="px-4 py-3 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white text-xs font-bold transition-colors disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Tab: Attachments (Multi-file Support) */}
              {activeTab === "ATTACHMENTS" && (
                <div className="pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Bug Proofs &amp; Attachments ({bug?.attachments?.length || 0})
                    </span>
                    <div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        multiple
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingFiles}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF6200] hover:bg-[#E55800] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isUploadingFiles ? "Uploading Files..." : "Upload Multiple Files"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-file Drag & Drop Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        handleFileUpload(Array.from(e.dataTransfer.files));
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className="p-6 border-2 border-dashed border-slate-300 hover:border-[#FF6200] bg-slate-50 rounded-2xl text-center cursor-pointer transition-all space-y-2 group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#FF6200]/10 text-[#FF6200] mx-auto flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      Drag &amp; Drop multiple screenshots or logs here, or <span className="text-[#FF6200] underline">browse</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Supports batch upload of PNG, JPG, MP4, PDF, HAR logs, and JSON artifacts
                    </p>
                  </div>

                  {uploadError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
                      {uploadError}
                    </div>
                  )}

                  <div className="space-y-2">
                    {(!bug?.attachments || bug.attachments.length === 0) ? (
                      <div className="text-center py-8 text-slate-400 text-xs italic">
                        No attachments uploaded for this defect yet.
                      </div>
                    ) : (
                      bug.attachments.map((att: any) => {
                        const attUrl = resolveStorageUrl(att.fileUrl);
                        return (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-xs text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <File className="w-5 h-5 text-[#FF6200] flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">{att.fileName}</div>
                              <div className="text-[10px] text-slate-500">
                                {(att.fileSize / 1024).toFixed(1)} KB &bull; Uploaded on {formatDateTime(att.createdAt)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <a
                              href={attUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                              title="Open attachment"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                            <a
                              href={attUrl}
                              download={att.fileName}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                              title="Download attachment"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                            {(isSuperAdmin(currentUser) ||
                              isManager(currentUser) ||
                              isTeamLead(currentUser?.role) ||
                              bug?.createdById === currentUser?.id ||
                              att.uploadedById === currentUser?.id ||
                              att.uploadedBy?.id === currentUser?.id) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachment(att.id, att.fileName)}
                                className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-500 transition-colors cursor-pointer"
                                title="Delete attachment"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

        {/* Right Properties Panel */}
        <div className="w-full md:w-80 shrink-0 bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 p-4 sm:p-6 space-y-5 md:overflow-y-auto min-h-0">
            <h3 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
              Defect Properties
            </h3>

            {/* Responsible Developer */}
            <div>
              <label className="block text-[11px] font-mono text-slate-500 uppercase mb-1">
                Assigned Developer
              </label>
              <select
                value={bug?.assignedToId || ""}
                onChange={(e) => handleUpdateBug({ assignedToId: e.target.value || null })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FF6200]"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role?.replace("_", " ")})
                  </option>
                ))}
              </select>
            </div>

            {/* QA Reporter */}
            <div>
              <label className="block text-[11px] font-mono text-slate-500 uppercase mb-1">QA Reporter</label>
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200">
                <div
                  className={`w-7 h-7 rounded-full bg-gradient-to-tr ${getAvatarGradient(
                    bug?.createdBy?.name
                  )} text-xs font-bold text-white flex items-center justify-center`}
                >
                  {getInitials(bug?.createdBy?.name)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">{bug?.createdBy?.name || "QA Engineer"}</div>
                  <div className="text-[10px] text-slate-500">{bug?.createdBy?.email}</div>
                </div>
              </div>
            </div>

            {/* Priority Dropdown */}
            <div>
              <label className="block text-[11px] font-mono text-slate-500 uppercase mb-1">Priority</label>
              <select
                value={bug?.priority || "MEDIUM"}
                onChange={(e) => handleUpdateBug({ priority: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FF6200]"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            {/* Severity Dropdown */}
            <div>
              <label className="block text-[11px] font-mono text-slate-500 uppercase mb-1">Severity</label>
              <select
                value={bug?.severity || "MEDIUM"}
                onChange={(e) => handleUpdateBug({ severity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FF6200]"
              >
                <option value="CRITICAL">Critical (Crash / Blocker)</option>
                <option value="MAJOR">Major</option>
                <option value="MEDIUM">Medium</option>
                <option value="MINOR">Minor</option>
                <option value="TRIVIAL">Trivial</option>
              </select>
            </div>

            {/* Environment */}
            <div>
              <label className="block text-[11px] font-mono text-slate-500 uppercase mb-1">Environment</label>
              <select
                value={bug?.environment || "Production"}
                onChange={(e) => handleUpdateBug({ environment: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FF6200]"
              >
                <option value="Production">Production</option>
                <option value="Staging">Staging</option>
                <option value="QA / Test">QA / Test</option>
                <option value="Development">Development</option>
              </select>
            </div>

            {/* Timestamps */}
            <div className="pt-3 border-t border-slate-200 space-y-2 text-[11px] text-slate-500">
              <div className="flex justify-between">
                <span>Reported:</span>
                <span className="text-slate-700 font-medium">{bug?.createdAt ? formatDateTime(bug.createdAt) : "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span className="text-slate-700 font-medium">{bug?.updatedAt ? formatDateTime(bug.updatedAt) : "—"}</span>
              </div>
            </div>
          </div>
      </div>

      {/* QA Fail Modal */}
      <QABugFailModal
        isOpen={isFailModalOpen}
        onClose={() => setIsFailModalOpen(false)}
        bugKey={bug?.bugKey || bugKey}
        bugTitle={bug?.title || ""}
        developerName={bug?.assignedTo?.name}
        onConfirmFail={handleFailConfirm}
      />

      <ConfirmActionModal
        isOpen={Boolean(pendingDeleteAtt)}
        title="Delete Attachment"
        message={`Are you sure you want to permanently delete "${pendingDeleteAtt?.fileName || ""}"?`}
        confirmLabel="Delete File"
        loading={isDeletingAtt}
        onConfirm={confirmDeleteAttachment}
        onClose={() => {
          if (!isDeletingAtt) setPendingDeleteAtt(null);
        }}
      />

      {isRejectModalOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in text-slate-800 overscroll-none">
          <div className="relative w-full max-w-md max-h-[90vh] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Reject Bug {bug?.bugKey || bugKey}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRejectConfirm} className="p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">
                  Rejection Reason <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Cannot reproduce on Staging / Working as designed / Duplicate"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-rose-500"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">
                  Additional Explanation (Optional)
                </label>
                <textarea
                  rows={3}
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  placeholder="Provide verification notes or environment details for audit accountability..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReject || !rejectReason.trim()}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingReject ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </ModalShell>
  );
}
