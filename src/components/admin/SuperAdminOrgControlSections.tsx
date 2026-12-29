"use client";

import React, { useMemo, useState } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Edit,
  Trash2,
  CheckSquare,
  RotateCcw,
  MessageSquare,
  Paperclip,
  FileText,
  Building2,
  ExternalLink,
  Download,
  ShieldAlert,
  Bug,
  X,
  UserPlus,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { ConfirmActionModal } from "@/components/modals/ConfirmActionModal";
import { ProjectMembersModal } from "@/components/modals/ProjectMembersModal";
import { SuperAdminTaskDetailModal } from "@/components/admin/SuperAdminTaskDetailModal";
import { SuperAdminBugDetailModal } from "@/components/admin/SuperAdminBugDetailModal";
import { formatDate, formatDateTime, getInitials, getAvatarGradient, resolveStorageUrl } from "@/lib/utils";

interface SuperAdminOrgControlSectionsProps {
  section: "projects-control" | "tasks-hub" | "departments";
  data: any;
  onRefresh: () => void;
  onDataUpdated?: () => void;
}

export function SuperAdminOrgControlSections({
  section,
  data,
  onRefresh,
  onDataUpdated,
}: SuperAdminOrgControlSectionsProps) {
  const projects: any[] = data?.projects || [];
  const tasks: any[] = data?.tasks || [];
  const bugs: any[] = data?.bugs || [];
  const members: any[] = data?.members || [];
  const departments: string[] = data?.departments || [];
  const departmentSummaries: any[] = data?.departmentSummaries || [];
  const documents: any[] = data?.documents || [];
  const attachments: any[] = data?.attachments || [];
  const discussions: any[] = data?.discussions || [];
  const pendingApprovals = data?.pendingApprovals || {
    reopenRequests: [],
    pendingLeaves: [],
    qaApprovals: [],
  };

  // Detail & action modal states
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [selectedBug, setSelectedBug] = useState<any | null>(null);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [membersModalProject, setMembersModalProject] = useState<any | null>(null);
  const [editingProject, setEditingProject] = useState<any | null>(null);
  const [deletingProject, setDeletingProject] = useState<any | null>(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  // Project create/edit form state
  const [projName, setProjName] = useState("");
  const [projKey, setProjKey] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStatus, setProjStatus] = useState("ACTIVE");
  const [projLeadId, setProjLeadId] = useState("");
  const [projManagerId, setProjManagerId] = useState("");
  const [projTeamLeadId, setProjTeamLeadId] = useState("");
  const [projStartDate, setProjStartDate] = useState("");
  const [projEndDate, setProjEndDate] = useState("");
  const [savingProj, setSavingProj] = useState(false);

  // Project filters
  const [projSearch, setProjSearch] = useState("");
  const [projStatusFilter, setProjStatusFilter] = useState("ALL");

  // Tasks hub sub-tabs & filters
  const [tasksSubTab, setTasksSubTab] = useState<"tasks" | "approvals" | "discussions" | "files">("tasks");
  const [taskSearch, setTaskSearch] = useState("");
  const [taskProjectFilter, setTaskProjectFilter] = useState("ALL");
  const [taskStatusFilter, setTaskStatusFilter] = useState("ALL");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState("ALL");
  const [reassignTask, setReassignTask] = useState<any | null>(null);
  const [reassignUserIds, setReassignUserIds] = useState<string[]>([]);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Discussions / files search
  const [feedSearch, setFeedSearch] = useState("");

  // Department management state
  const [isCreateDeptOpen, setIsCreateDeptOpen] = useState(false);
  const [deptNameInput, setDeptNameInput] = useState("");
  const [deptCodeInput, setDeptCodeInput] = useState("");
  const [deptDescInput, setDeptDescInput] = useState("");
  const [deptManagerInput, setDeptManagerInput] = useState("");
  const [savingDept, setSavingDept] = useState(false);
  const [assignDeptModal, setAssignDeptModal] = useState<{ deptName: string } | null>(null);
  const [selectedDeptMemberId, setSelectedDeptMemberId] = useState("");

  const notifyRefresh = () => {
    onRefresh();
    if (onDataUpdated) onDataUpdated();
  };

  // Filtered projects
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (projStatusFilter === "DELAYED") {
        if (!p.isDelayed) return false;
      } else if (projStatusFilter !== "ALL" && p.status !== projStatusFilter) {
        return false;
      }
      if (projSearch.trim()) {
        const q = projSearch.toLowerCase();
        if (
          !p.name?.toLowerCase().includes(q) &&
          !p.key?.toLowerCase().includes(q) &&
          !p.manager?.name?.toLowerCase().includes(q) &&
          !p.lead?.name?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [projects, projStatusFilter, projSearch]);

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskProjectFilter !== "ALL" && t.projectId !== taskProjectFilter) return false;
      if (taskAssigneeFilter !== "ALL" && !t.assignees?.some((a: any) => a.id === taskAssigneeFilter)) {
        return false;
      }
      if (taskStatusFilter !== "ALL") {
        if (taskStatusFilter === "OVERDUE") {
          if (!t.isOverdue) return false;
        } else if (taskStatusFilter === "PENDING") {
          if (!["TODO", "PENDING", "NEW", "OPEN"].includes(t.status)) return false;
        } else if (taskStatusFilter === "COMPLETED") {
          if (!["COMPLETED", "DONE"].includes(t.status)) return false;
        } else if (t.status !== taskStatusFilter) {
          return false;
        }
      }
      if (taskSearch.trim()) {
        const q = taskSearch.toLowerCase();
        if (
          !t.taskKey?.toLowerCase().includes(q) &&
          !t.title?.toLowerCase().includes(q) &&
          !t.projectName?.toLowerCase().includes(q) &&
          !t.assignees?.some((a: any) => a.name?.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, taskProjectFilter, taskAssigneeFilter, taskStatusFilter, taskSearch]);

  const filteredDiscussions = useMemo(() => {
    if (!feedSearch.trim()) return discussions;
    const q = feedSearch.toLowerCase();
    return discussions.filter(
      (d) =>
        d.entityKey?.toLowerCase().includes(q) ||
        d.entityTitle?.toLowerCase().includes(q) ||
        d.projectName?.toLowerCase().includes(q) ||
        d.content?.toLowerCase().includes(q) ||
        d.author?.name?.toLowerCase().includes(q)
    );
  }, [discussions, feedSearch]);

  const filteredDocuments = useMemo(() => {
    if (!feedSearch.trim()) return documents;
    const q = feedSearch.toLowerCase();
    return documents.filter(
      (d) =>
        d.title?.toLowerCase().includes(q) ||
        d.fileName?.toLowerCase().includes(q) ||
        d.department?.toLowerCase().includes(q) ||
        d.category?.toLowerCase().includes(q)
    );
  }, [documents, feedSearch]);

  const filteredAttachments = useMemo(() => {
    if (!feedSearch.trim()) return attachments;
    const q = feedSearch.toLowerCase();
    return attachments.filter(
      (a) =>
        a.fileName?.toLowerCase().includes(q) ||
        a.entityKey?.toLowerCase().includes(q) ||
        a.projectName?.toLowerCase().includes(q)
    );
  }, [attachments, feedSearch]);

  const openEditProject = (p: any) => {
    setEditingProject(p);
    setProjName(p.name || "");
    setProjKey(p.key || "");
    setProjDesc(p.description || "");
    setProjStatus(p.status || "ACTIVE");
    setProjLeadId(p.lead?.id || "");
    setProjManagerId(p.manager?.id || "");
    setProjTeamLeadId(p.teamLead?.id || "");
    setProjStartDate(p.startDate ? new Date(p.startDate).toISOString().split("T")[0] : "");
    setProjEndDate(p.endDate ? new Date(p.endDate).toISOString().split("T")[0] : "");
  };

  const resetProjForm = () => {
    setProjName("");
    setProjKey("");
    setProjDesc("");
    setProjStatus("ACTIVE");
    setProjLeadId("");
    setProjManagerId("");
    setProjTeamLeadId("");
    setProjStartDate("");
    setProjEndDate("");
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    setSavingProj(true);
    try {
      const isEdit = Boolean(editingProject);
      const url = isEdit ? `/api/projects/${editingProject.id}` : "/api/projects";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: projName.trim(),
          ...(isEdit ? {} : { key: projKey.trim().toUpperCase() }),
          description: projDesc.trim(),
          status: projStatus,
          leadId: projLeadId || undefined,
          managerId: projManagerId || null,
          teamLeadId: projTeamLeadId || null,
          startDate: projStartDate || null,
          endDate: projEndDate || null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingProject(null);
        setIsCreateProjectOpen(false);
        resetProjForm();
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to save project");
      }
    } catch {
      alert("Network error saving project");
    } finally {
      setSavingProj(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!deletingProject) return;
    setSavingProj(true);
    try {
      const res = await fetch(`/api/projects/${deletingProject.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setDeletingProject(null);
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to delete project");
      }
    } catch {
      alert("Network error deleting project");
    } finally {
      setSavingProj(false);
    }
  };

  const handleUpdateTaskField = async (taskKey: string, payload: Record<string, any>) => {
    setActionBusyId(taskKey);
    try {
      const res = await fetch(`/api/tasks/${taskKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to update task");
      }
    } catch {
      alert("Network error updating task");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignTask) return;
    await handleUpdateTaskField(reassignTask.taskKey, { assigneeIds: reassignUserIds });
    setReassignTask(null);
  };

  const handleLeaveAction = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    setActionBusyId(leaveId);
    try {
      const res = await fetch("/api/hrms/leave", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leaveId,
          status,
          comment: status === "APPROVED" ? "Approved by Super Admin" : "Rejected by Super Admin",
        }),
      });
      const json = await res.json();
      if (json.success) {
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to update leave");
      }
    } catch {
      alert("Network error updating leave");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptNameInput.trim() || !deptCodeInput.trim()) return;
    setSavingDept(true);
    try {
      const res = await fetch("/api/hrms/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: deptNameInput.trim(),
          code: deptCodeInput.trim().toUpperCase(),
          description: deptDescInput.trim(),
          managerId: deptManagerInput || null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setIsCreateDeptOpen(false);
        setDeptNameInput("");
        setDeptCodeInput("");
        setDeptDescInput("");
        setDeptManagerInput("");
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to create department");
      }
    } catch {
      alert("Network error creating department");
    } finally {
      setSavingDept(false);
    }
  };

  const handleAssignMemberToDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignDeptModal || !selectedDeptMemberId) return;
    setSavingDept(true);
    try {
      const res = await fetch(`/api/admin/members/${selectedDeptMemberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ department: assignDeptModal.deptName }),
      });
      const json = await res.json();
      if (json.success) {
        setAssignDeptModal(null);
        setSelectedDeptMemberId("");
        notifyRefresh();
      } else {
        alert(json.error?.message || "Failed to assign member");
      }
    } catch {
      alert("Network error assigning department");
    } finally {
      setSavingDept(false);
    }
  };

  const projectTasksBreakdown = useMemo(() => {
    if (!selectedProject) return [];
    return tasks.filter((t) => t.projectId === selectedProject.id);
  }, [selectedProject, tasks]);

  const projectBugsBreakdown = useMemo(() => {
    if (!selectedProject) return [];
    return bugs.filter((b) => b.projectId === selectedProject.id);
  }, [selectedProject, bugs]);

  return (
    <div className="space-y-4">
      {/* ========================================================
          PROJECTS & PROGRESS CONTROL SECTION
      ======================================================== */}
      {section === "projects-control" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search projects, keys, leads, managers..."
                  value={projSearch}
                  onChange={(e) => setProjSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>
              <select
                value={projStatusFilter}
                onChange={(e) => setProjStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
              >
                <option value="ALL">All Statuses ({projects.length})</option>
                <option value="ACTIVE">Active ({projects.filter((p) => p.status === "ACTIVE").length})</option>
                <option value="COMPLETED">Completed ({projects.filter((p) => p.status === "COMPLETED").length})</option>
                <option value="ON_HOLD">On Hold ({projects.filter((p) => p.status === "ON_HOLD").length})</option>
                <option value="DELAYED">Delayed / Bottlenecked ({projects.filter((p) => p.isDelayed).length})</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                resetProjForm();
                setIsCreateProjectOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Organization Project</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-3">Manager &amp; Lead</th>
                    <th className="py-3 px-3">Status &amp; Timeline</th>
                    <th className="py-3 px-3">Completion</th>
                    <th className="py-3 px-3">Tasks Breakdown</th>
                    <th className="py-3 px-3">Bottlenecks / Bugs</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProjects.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No projects match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProjects.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProject(p)}
                        className="hover:bg-orange-50/30 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-[#FF6200] bg-orange-50 border border-orange-200 px-2 py-0.5 rounded">
                              {p.key}
                            </span>
                            <span className="font-bold text-slate-900">{p.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs mt-0.5">
                            {p.description || "No description"} &bull; {p.members?.length || 0} members
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">
                            PM: {p.manager?.name || p.lead?.name || "Unassigned"}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            TL: {p.teamLead?.name || p.lead?.name || "—"}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              p.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : p.status === "ON_HOLD"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {p.status}
                          </span>
                          <div className="text-[10px] text-slate-500 mt-1">
                            {p.startDate ? formatDate(p.startDate) : "—"} → {p.endDate ? formatDate(p.endDate) : "No deadline"}
                          </div>
                        </td>
                        <td className="py-3 px-3 w-36">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 mb-1">
                            <span>{p.stats?.progressPercent ?? 0}%</span>
                            <span className="text-[10px] text-slate-400">
                              {p.stats?.completedTasks ?? 0}/{p.stats?.totalTasks ?? 0}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#FF6200] rounded-full transition-all"
                              style={{ width: `${p.stats?.progressPercent ?? 0}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[10px] font-mono">
                          <span className="text-amber-600 font-bold">{p.stats?.pendingTasks ?? 0}P</span> /{" "}
                          <span className="text-blue-600 font-bold">{p.stats?.inProgressTasks ?? 0}IP</span> /{" "}
                          <span className="text-emerald-600 font-bold">{p.stats?.completedTasks ?? 0}D</span> /{" "}
                          <span className="text-rose-600 font-bold">{p.stats?.overdueTasks ?? 0}OD</span>
                        </td>
                        <td className="py-3 px-3">
                          {p.isDelayed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{p.bottlenecks?.[0] || "Delayed"}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] text-emerald-600 font-semibold">On Track</span>
                          )}
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Bugs: {p.stats?.openBugs ?? 0} open / {p.stats?.totalBugs ?? 0} total
                          </div>
                        </td>
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setMembersModalProject(p)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="Assign Managers & Team Members"
                            >
                              <Users className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProject(p)}
                              className="p-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6200] cursor-pointer"
                              title="Edit Project & Deadlines"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProject(p)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                              title="Delete Project"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TASKS, DEADLINES, APPROVALS, DISCUSSIONS & FILES HUB
      ======================================================== */}
      {section === "tasks-hub" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs">
            {[
              { id: "tasks", label: `All Organization Tasks (${tasks.length})` },
              {
                id: "approvals",
                label: `Pending Approvals (${
                  pendingApprovals.reopenRequests.length +
                  pendingApprovals.pendingLeaves.length +
                  pendingApprovals.qaApprovals.length
                })`,
              },
              { id: "discussions", label: `Discussions & Comments (${discussions.length})` },
              {
                id: "files",
                label: `Attachments & Vault Docs (${attachments.length + documents.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTasksSubTab(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                  tasksSubTab === tab.id
                    ? "bg-orange-50 text-[#FF6200] border border-orange-200"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {tasksSubTab === "tasks" && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search task key, title, assignee, project..."
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <select
                  value={taskProjectFilter}
                  onChange={(e) => setTaskProjectFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <option value="ALL">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.key} — {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={taskStatusFilter}
                  onChange={(e) => setTaskStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="OVERDUE">Overdue Only</option>
                  <option value="PENDING">Pending / To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="COMPLETED">Completed / Done</option>
                  <option value="CLOSED">Closed</option>
                  <option value="BLOCKED">Blocked</option>
                </select>
                <select
                  value={taskAssigneeFilter}
                  onChange={(e) => setTaskAssigneeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <option value="ALL">All Assignees</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                      <tr>
                        <th className="py-3 px-3">Task ID</th>
                        <th className="py-3 px-3">Title &amp; Project</th>
                        <th className="py-3 px-3">Assignees</th>
                        <th className="py-3 px-3">Priority</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Deadline</th>
                        <th className="py-3 px-3 text-right">Admin Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTasks.slice(0, 150).map((t) => (
                        <tr
                          key={t.id}
                          onClick={() => setSelectedTask(t)}
                          className="hover:bg-orange-50/30 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-3 font-mono font-bold text-[#FF6200] whitespace-nowrap">
                            {t.taskKey}
                          </td>
                          <td className="py-3 px-3 max-w-xs">
                            <div className="font-bold text-slate-900 truncate">{t.title}</div>
                            <div className="text-[10px] text-slate-500">
                              {t.projectName} &bull; Reporter: {t.assignedBy?.name || "System"}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {t.assignees?.length > 0
                              ? t.assignees.map((a: any) => a.name).join(", ")
                              : "Unassigned"}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-bold text-[11px]">{t.priority}</td>
                          <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={t.status}
                              disabled={actionBusyId === t.taskKey}
                              onChange={(e) => handleUpdateTaskField(t.taskKey, { status: e.target.value })}
                              className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold uppercase cursor-pointer"
                            >
                              <option value="TODO">TODO</option>
                              <option value="IN_PROGRESS">IN PROGRESS</option>
                              <option value="IN_REVIEW">IN REVIEW</option>
                              <option value="READY_FOR_TESTING">READY FOR TESTING</option>
                              <option value="COMPLETED">COMPLETED</option>
                              <option value="CLOSED">CLOSED</option>
                              <option value="BLOCKED">BLOCKED</option>
                            </select>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {t.deadline ? (
                              <span className={t.isOverdue ? "text-rose-600 font-bold" : "text-slate-600"}>
                                {formatDate(t.deadline)}
                                {t.isOverdue ? " (Overdue)" : ""}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => {
                                setReassignTask(t);
                                setReassignUserIds(t.assignees?.map((a: any) => a.id) || []);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6200] border border-orange-200 text-[10px] font-bold cursor-pointer"
                            >
                              Reassign
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tasksSubTab === "approvals" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Reopen Requests */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#FF6200]" />
                  <span>Task Reopen Requests ({pendingApprovals.reopenRequests.length})</span>
                </h3>
                {pendingApprovals.reopenRequests.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">No pending reopen requests.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingApprovals.reopenRequests.map((req: any) => (
                      <div key={req.taskId} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#FF6200]">{req.taskKey}</span>
                          <span className="text-[10px] text-slate-500">{formatDateTime(req.requestedAt)}</span>
                        </div>
                        <div className="font-bold text-slate-900">{req.title}</div>
                        <div className="text-[11px] text-slate-600">{req.description}</div>
                        <button
                          type="button"
                          disabled={actionBusyId === req.taskKey}
                          onClick={() => handleUpdateTaskField(req.taskKey, { status: "IN_PROGRESS" })}
                          className="w-full py-1.5 rounded-lg bg-[#FF6200] hover:bg-[#e05600] text-white font-bold text-[11px] cursor-pointer"
                        >
                          Approve &amp; Reopen Task
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Leave Approvals */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span>Pending Leave Approvals ({pendingApprovals.pendingLeaves.length})</span>
                </h3>
                {pendingApprovals.pendingLeaves.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">No pending leave applications.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingApprovals.pendingLeaves.map((lv: any) => (
                      <div key={lv.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{lv.user?.name}</span>
                          <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                            {lv.leaveType} ({lv.daysCount}d)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {formatDate(lv.startDate)} → {formatDate(lv.endDate)}
                        </div>
                        <div className="text-[11px] text-slate-500">{lv.reason}</div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={actionBusyId === lv.id}
                            onClick={() => handleLeaveAction(lv.id, "APPROVED")}
                            className="flex-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === lv.id}
                            onClick={() => handleLeaveAction(lv.id, "REJECTED")}
                            className="flex-1 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* QA Verification Queue */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-2">
                  <Bug className="w-4 h-4 text-purple-600" />
                  <span>Bugs Awaiting QA Sign-Off ({pendingApprovals.qaApprovals.length})</span>
                </h3>
                {pendingApprovals.qaApprovals.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">No bugs waiting in QA queue.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingApprovals.qaApprovals.map((qa: any) => {
                      const fullBug = bugs.find((b) => b.id === qa.id);
                      return (
                        <div
                          key={qa.id}
                          onClick={() => fullBug && setSelectedBug(fullBug)}
                          className="p-3 rounded-xl bg-purple-50/40 border border-purple-200 hover:border-purple-400 cursor-pointer space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-purple-700">{qa.bugKey}</span>
                            <span className="text-[10px] font-bold text-slate-500">{qa.priority}</span>
                          </div>
                          <div className="font-bold text-slate-900">{qa.title}</div>
                          <div className="text-[10px] text-slate-500">
                            {qa.projectName} &bull; Dev: {qa.assignedDeveloper}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tasksSubTab === "discussions" && (
            <div className="space-y-3">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search discussions by project, author, key, or text..."
                  value={feedSearch}
                  onChange={(e) => setFeedSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                />
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
                {filteredDiscussions.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">No discussions found.</div>
                ) : (
                  filteredDiscussions.map((d) => (
                    <div key={d.id} className="p-4 flex items-start justify-between gap-4 text-xs hover:bg-slate-50">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{d.author?.name || "Member"}</span>
                          <span className="px-2 py-0.5 rounded bg-orange-50 text-[#FF6200] font-mono font-bold text-[10px]">
                            {d.entityKey}
                          </span>
                          <span className="text-slate-500">{d.projectName}</span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{d.content}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                        {formatDateTime(d.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tasksSubTab === "files" && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search submitted documents & task attachments..."
                  value={feedSearch}
                  onChange={(e) => setFeedSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Submitted Vault Documents */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#FF6200]" />
                    <span>Organization Vault Documents ({filteredDocuments.length})</span>
                  </h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {filteredDocuments.map((doc) => {
                      const url = resolveStorageUrl(doc.fileUrl);
                      return (
                        <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{doc.title}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {doc.department} &bull; {doc.category} &bull; v{doc.version} &bull; {doc.status}
                            </div>
                          </div>
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 shrink-0"
                            title="Open Document"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Task & Bug Attachments */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-blue-600" />
                    <span>Task &amp; Bug Attachments ({filteredAttachments.length})</span>
                  </h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {filteredAttachments.map((att) => {
                      const url = resolveStorageUrl(att.fileUrl);
                      return (
                        <div key={att.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{att.fileName}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {att.entityKey} ({att.projectName}) &bull; {(att.fileSize / 1024).toFixed(1)} KB &bull;{" "}
                              {att.uploadedBy?.name || "Member"}
                            </div>
                          </div>
                          <a
                            href={url}
                            download={att.fileName}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 shrink-0"
                            title="Download Attachment"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          DEPARTMENTS & TEAMS SECTION
      ======================================================== */}
      {section === "departments" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Organization Departments &amp; Teams</h2>
              <p className="text-xs text-slate-500">
                Create departments, assign members, and inspect department workload and defect density.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateDeptOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Department</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departmentSummaries.map((dept) => (
              <div key={dept.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-orange-50 text-[#FF6200] border border-orange-200">
                        {dept.code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{dept.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssignDeptModal({ deptName: dept.name })}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-[#FF6200] text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Assign</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">Members</div>
                      <div className="text-base font-black text-slate-900">{dept.memberCount}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">Tasks (Done)</div>
                      <div className="text-base font-black text-emerald-600">
                        {dept.completedTasks}/{dept.totalTasks}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">Overdue / Bugs</div>
                      <div className="text-base font-black text-rose-600">
                        {dept.overdueTasks} / {dept.openBugs}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {dept.members.slice(0, 6).map((m: any) => (
                    <span
                      key={m.id}
                      className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-medium"
                    >
                      {m.name}
                    </span>
                  ))}
                  {dept.members.length > 6 && (
                    <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6200] text-[10px] font-bold">
                      +{dept.members.length - 6} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================
          MODALS
      ======================================================== */}
      {/* Project-Wise Task Breakdown & Bottlenecks Modal */}
      <ModalShell
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        titleId="sa-project-breakdown-title"
        maxWidthClass="max-w-5xl"
        roundedClass="rounded-2xl"
      >
        {selectedProject && (
          <>
            <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-orange-50 text-[#FF6200] border border-orange-200">
                    {selectedProject.key}
                  </span>
                  <h2 id="sa-project-breakdown-title" className="text-base font-bold text-slate-900">
                    {selectedProject.name} — Organization Breakdown
                  </h2>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Progress: {selectedProject.stats?.progressPercent ?? 0}% &bull; Manager:{" "}
                  {selectedProject.manager?.name || selectedProject.lead?.name || "Unassigned"} &bull;{" "}
                  {selectedProject.members?.length || 0} members
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5 text-xs">
              {selectedProject.bottlenecks?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <div>
                    <strong>Delay &amp; Bottleneck Alerts:</strong>{" "}
                    {selectedProject.bottlenecks.join(" • ")}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                {[
                  { label: "Total Tasks", val: selectedProject.stats?.totalTasks ?? 0 },
                  { label: "Pending", val: selectedProject.stats?.pendingTasks ?? 0 },
                  { label: "In Progress", val: selectedProject.stats?.inProgressTasks ?? 0 },
                  { label: "In Review", val: selectedProject.stats?.inReviewTasks ?? 0 },
                  { label: "Completed", val: selectedProject.stats?.completedTasks ?? 0 },
                  { label: "Overdue", val: selectedProject.stats?.overdueTasks ?? 0 },
                ].map((stat) => (
                  <div key={stat.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono uppercase text-slate-500">{stat.label}</div>
                    <div className="text-lg font-black text-slate-900 mt-0.5">{stat.val}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-600">
                  Project Tasks ({projectTasksBreakdown.length})
                </h3>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {projectTasksBreakdown.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      className="p-3 rounded-xl border border-slate-200 hover:border-[#FF6200] bg-white cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#FF6200]">{t.taskKey}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">
                            {t.status}
                          </span>
                          {t.isOverdue && (
                            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold">
                              Overdue
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-slate-900 truncate mt-0.5">{t.title}</div>
                      </div>
                      <div className="text-right text-[11px] text-slate-500 shrink-0">
                        {t.assignees?.map((a: any) => a.name).join(", ") || "Unassigned"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-600">
                  Project Bugs ({projectBugsBreakdown.length})
                </h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {projectBugsBreakdown.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => setSelectedBug(b)}
                      className="p-3 rounded-xl border border-slate-200 hover:border-red-400 bg-white cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-red-600 mr-2">{b.bugKey}</span>
                        <span className="font-bold text-slate-900">{b.title}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold shrink-0">
                        {b.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="shrink-0 px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </>
        )}
      </ModalShell>

      {/* Create / Edit Project Modal */}
      <ModalShell
        isOpen={isCreateProjectOpen || Boolean(editingProject)}
        onClose={() => {
          setIsCreateProjectOpen(false);
          setEditingProject(null);
        }}
        titleId="sa-project-form-title"
        maxWidthClass="max-w-xl"
        roundedClass="rounded-2xl"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 id="sa-project-form-title" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[#FF6200]" />
            <span>{editingProject ? `Edit Project (${editingProject.key})` : "Create New Organization Project"}</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setIsCreateProjectOpen(false);
              setEditingProject(null);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveProject} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
          <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Key *</label>
                <input
                  type="text"
                  required={!editingProject}
                  disabled={Boolean(editingProject)}
                  maxLength={8}
                  value={projKey}
                  onChange={(e) => setProjKey(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono uppercase disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={projStatus}
                  onChange={(e) => setProjStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ON_HOLD">ON HOLD</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={projStartDate}
                  onChange={(e) => setProjStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={projEndDate}
                  onChange={(e) => setProjEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Project Manager</label>
                <select
                  value={projManagerId}
                  onChange={(e) => setProjManagerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="">-- Select --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Team Lead</label>
                <select
                  value={projTeamLeadId}
                  onChange={(e) => setProjTeamLeadId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="">-- Select --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Project Lead</label>
                <select
                  value={projLeadId}
                  onChange={(e) => setProjLeadId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="">-- Default --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                setIsCreateProjectOpen(false);
                setEditingProject(null);
              }}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProj}
              className="px-5 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {savingProj ? "Saving..." : editingProject ? "Save Project Changes" : "Create Project"}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Reassign Task Modal */}
      <ModalShell
        isOpen={Boolean(reassignTask)}
        onClose={() => setReassignTask(null)}
        titleId="sa-reassign-task-title"
        maxWidthClass="max-w-md"
        roundedClass="rounded-2xl"
      >
        {reassignTask && (
          <>
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 id="sa-reassign-task-title" className="text-sm font-bold text-slate-900">
                Reassign Task #{reassignTask.taskKey}
              </h2>
              <button
                type="button"
                onClick={() => setReassignTask(null)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveReassign} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-2">
                <p className="text-slate-600 mb-2 font-medium">{reassignTask.title}</p>
                {members.filter((m) => m.isActive).map((m) => {
                  const checked = reassignUserIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer ${
                        checked ? "bg-orange-50 border-orange-300" : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setReassignUserIds((prev) =>
                              prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                            )
                          }
                        />
                        <span className="font-bold text-slate-800">{m.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-500">{m.department}</span>
                    </label>
                  );
                })}
              </div>
              <div className="shrink-0 flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setReassignTask(null)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white font-bold cursor-pointer"
                >
                  Save Assignment
                </button>
              </div>
            </form>
          </>
        )}
      </ModalShell>

      {/* Create Department Modal */}
      <ModalShell
        isOpen={isCreateDeptOpen}
        onClose={() => setIsCreateDeptOpen(false)}
        titleId="sa-create-dept-title"
        maxWidthClass="max-w-md"
        roundedClass="rounded-2xl"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 id="sa-create-dept-title" className="text-sm font-bold text-slate-900">
            Create Organization Department
          </h2>
          <button
            type="button"
            onClick={() => setIsCreateDeptOpen(false)}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleCreateDepartment} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
          <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Platform Engineering"
                value={deptNameInput}
                onChange={(e) => setDeptNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. ENG"
                value={deptCodeInput}
                onChange={(e) => setDeptCodeInput(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono uppercase"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Lead / Manager</label>
              <select
                value={deptManagerInput}
                onChange={(e) => setDeptManagerInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="">-- Optional --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={deptDescInput}
                onChange={(e) => setDeptDescInput(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>
          <div className="shrink-0 flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setIsCreateDeptOpen(false)}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDept}
              className="px-5 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {savingDept ? "Creating..." : "Create Department"}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Assign Member to Department Modal */}
      <ModalShell
        isOpen={Boolean(assignDeptModal)}
        onClose={() => setAssignDeptModal(null)}
        titleId="sa-assign-dept-title"
        maxWidthClass="max-w-md"
        roundedClass="rounded-2xl"
      >
        {assignDeptModal && (
          <>
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 id="sa-assign-dept-title" className="text-sm font-bold text-slate-900">
                Assign Member to {assignDeptModal.deptName}
              </h2>
              <button
                type="button"
                onClick={() => setAssignDeptModal(null)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAssignMemberToDept} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-3">
                <label className="block font-semibold text-slate-700">Select Employee *</label>
                <select
                  required
                  value={selectedDeptMemberId}
                  onChange={(e) => setSelectedDeptMemberId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="">-- Select Team Member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.department} • {m.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="shrink-0 flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setAssignDeptModal(null)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDept || !selectedDeptMemberId}
                  className="px-5 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingDept ? "Assigning..." : "Assign to Department"}
                </button>
              </div>
            </form>
          </>
        )}
      </ModalShell>

      {membersModalProject && (
        <ProjectMembersModal
          isOpen={Boolean(membersModalProject)}
          onClose={() => setMembersModalProject(null)}
          projectId={membersModalProject.id}
          projectName={membersModalProject.name}
          projectKey={membersModalProject.key}
          canManage={true}
          onMembersUpdated={notifyRefresh}
        />
      )}

      <ConfirmActionModal
        isOpen={Boolean(deletingProject)}
        title="Delete Project"
        message={`Are you sure you want to permanently delete project "${deletingProject?.name || ""}" (${deletingProject?.key || ""}) and all its tasks?`}
        confirmLabel="Delete Project"
        loading={savingProj}
        onConfirm={handleDeleteProject}
        onClose={() => !savingProj && setDeletingProject(null)}
      />

      <SuperAdminTaskDetailModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
      />

      <SuperAdminBugDetailModal
        bug={selectedBug}
        isOpen={Boolean(selectedBug)}
        onClose={() => setSelectedBug(null)}
      />
    </div>
  );
}
