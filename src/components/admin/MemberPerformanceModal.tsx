"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  UserCheck,
  CheckSquare,
  Bug,
  Activity,
  ShieldCheck,
  Calendar,
  Building2,
  Briefcase,
  Clock,
  Filter,
  RotateCcw,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { SuperAdminTaskDetailModal } from "@/components/admin/SuperAdminTaskDetailModal";
import { SuperAdminBugDetailModal } from "@/components/admin/SuperAdminBugDetailModal";
import { formatDate, formatDateTime, getInitials, getAvatarGradient } from "@/lib/utils";

interface MemberPerformanceModalProps {
  member: any | null;
  tasks: any[];
  bugs: any[];
  qaTickets: any[];
  projects: any[];
  departments: string[];
  isOpen: boolean;
  onClose: () => void;
}

function matchesDateRange(dateValue: string | Date | null | undefined, startDate: string, endDate: string): boolean {
  if (!startDate && !endDate) return true;
  if (!dateValue) return false;
  const ts = new Date(dateValue).getTime();
  if (isNaN(ts)) return false;
  if (startDate) {
    const startTs = new Date(`${startDate}T00:00:00`).getTime();
    if (ts < startTs) return false;
  }
  if (endDate) {
    const endTs = new Date(`${endDate}T23:59:59.999`).getTime();
    if (ts > endTs) return false;
  }
  return true;
}

export function MemberPerformanceModal({
  member,
  tasks,
  bugs,
  qaTickets,
  projects,
  departments,
  isOpen,
  onClose,
}: MemberPerformanceModalProps) {
  const [sectionTab, setSectionTab] = useState<"tasks" | "bugs" | "qa" | "activity">("tasks");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [taskStatusFilter, setTaskStatusFilter] = useState("ALL");
  const [bugStatusFilter, setBugStatusFilter] = useState("ALL");

  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [selectedBug, setSelectedBug] = useState<any | null>(null);

  const memberTasks = useMemo(() => {
    if (!member) return [];
    return tasks.filter((t) => {
      const isMemberTask =
        t.assignees?.some((a: any) => a.id === member.id) || t.assignedBy?.id === member.id;
      if (!isMemberTask) return false;
      if (!matchesDateRange(t.createdAt, startDate, endDate)) return false;
      if (projectFilter !== "ALL" && t.projectId !== projectFilter) return false;
      if (
        deptFilter !== "ALL" &&
        !t.assignees?.some((a: any) => a.department === deptFilter) &&
        t.assignedBy?.department !== deptFilter
      ) {
        return false;
      }
      if (taskStatusFilter !== "ALL") {
        if (taskStatusFilter === "REOPENED") {
          if (!t.reopened) return false;
        } else if (taskStatusFilter === "PENDING") {
          if (!["TODO", "PENDING", "NEW", "OPEN"].includes(t.status)) return false;
        } else if (taskStatusFilter === "ON_HOLD") {
          if (!["BLOCKED", "ON_HOLD"].includes(t.status)) return false;
        } else if (taskStatusFilter === "COMPLETED") {
          if (!["COMPLETED", "DONE"].includes(t.status)) return false;
        } else if (taskStatusFilter === "IN_REVIEW") {
          if (!["IN_REVIEW", "READY_FOR_TESTING"].includes(t.status)) return false;
        } else if (t.status !== taskStatusFilter) {
          return false;
        }
      }
      return true;
    });
  }, [member, tasks, startDate, endDate, deptFilter, projectFilter, taskStatusFilter]);

  const memberBugs = useMemo(() => {
    if (!member) return [];
    return bugs.filter((b) => {
      const isRelated =
        b.assignedDeveloper?.id === member.id ||
        b.reportedBy?.id === member.id ||
        b.qaMember?.id === member.id ||
        b.rejectedBy?.id === member.id;
      if (!isRelated) return false;
      if (!matchesDateRange(b.reportedDate, startDate, endDate)) return false;
      if (projectFilter !== "ALL" && b.projectId !== projectFilter) return false;
      if (
        deptFilter !== "ALL" &&
        b.reporterDepartment !== deptFilter &&
        b.developerDepartment !== deptFilter
      ) {
        return false;
      }
      if (bugStatusFilter !== "ALL") {
        if (bugStatusFilter === "REOPENED") {
          if (!b.wasReopened) return false;
        } else if (b.status !== bugStatusFilter) {
          return false;
        }
      }
      return true;
    });
  }, [member, bugs, startDate, endDate, deptFilter, projectFilter, bugStatusFilter]);

  const memberQATickets = useMemo(() => {
    if (!member) return [];
    return qaTickets.filter((t) => {
      if (t.assignedToId !== member.id && t.createdById !== member.id) return false;
      if (!matchesDateRange(t.createdAt, startDate, endDate)) return false;
      if (projectFilter !== "ALL" && t.projectId !== projectFilter) return false;
      return true;
    });
  }, [member, qaTickets, startDate, endDate, projectFilter]);

  const memberActivities = useMemo(() => {
    if (!member) return [];
    const items: any[] = [];
    for (const t of tasks) {
      for (const act of t.history || []) {
        if (act.userId === member.id && matchesDateRange(act.createdAt, startDate, endDate)) {
          items.push({ ...act, entityLabel: t.taskKey, entityType: "TASK", entityRef: t });
        }
      }
    }
    for (const b of bugs) {
      for (const act of b.history || []) {
        if (act.userId === member.id && matchesDateRange(act.createdAt, startDate, endDate)) {
          items.push({ ...act, entityLabel: b.bugKey, entityType: "BUG", entityRef: b });
        }
      }
    }
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [member, tasks, bugs, startDate, endDate]);

  if (!isOpen || !member) return null;

  const taskCats = {
    assigned: memberTasks.filter((t) => t.assignees?.some((a: any) => a.id === member.id)).length,
    pending: memberTasks.filter((t) => ["TODO", "PENDING", "NEW", "OPEN"].includes(t.status)).length,
    inProgress: memberTasks.filter((t) => t.status === "IN_PROGRESS").length,
    inReview: memberTasks.filter((t) => ["IN_REVIEW", "READY_FOR_TESTING"].includes(t.status)).length,
    completed: memberTasks.filter((t) => ["COMPLETED", "DONE"].includes(t.status)).length,
    closed: memberTasks.filter((t) => t.status === "CLOSED").length,
    reopened: memberTasks.filter((t) => t.reopened).length,
    onHold: memberTasks.filter((t) => ["BLOCKED", "ON_HOLD"].includes(t.status)).length,
    rejected: memberTasks.filter((t) => t.status === "REJECTED").length,
  };

  const completionRate =
    member.stats.totalAssignedTasks > 0
      ? Math.round(
          ((member.stats.completedTasks + member.stats.closedTasks) / member.stats.totalAssignedTasks) * 100
        )
      : 0;
  const resolutionRate =
    member.stats.totalBugsAssigned > 0
      ? Math.round((member.stats.bugsResolved / member.stats.totalBugsAssigned) * 100)
      : 0;

  return (
    <>
      <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        titleId="member-perf-modal-title"
        maxWidthClass="max-w-6xl"
        roundedClass="rounded-2xl"
      >
        {/* Sticky Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            {member.avatarUrl ? (
              <img
                src={member.avatarUrl}
                alt={member.name}
                className="w-11 h-11 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${getAvatarGradient(
                  member.name
                )} text-sm font-bold text-white flex items-center justify-center shrink-0`}
              >
                {getInitials(member.name)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="member-perf-modal-title" className="text-base font-bold text-slate-900 truncate">
                  {member.name}
                </h2>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-700">
                  {member.employeeId}
                </span>
                <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[10px] font-bold text-[#FF6200]">
                  {member.role?.replace(/_/g, " ")}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    member.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                  }`}
                >
                  {member.accountStatus}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {member.designation} &bull; {member.department} &bull; Joined{" "}
                {member.joiningDate ? formatDate(member.joiningDate) : "—"} &bull; Last Activity:{" "}
                {member.lastActivity ? formatDateTime(member.lastActivity) : "—"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member performance dashboard"
            className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6 space-y-5 text-xs text-slate-700">
          {/* Performance Analytics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-mono uppercase text-slate-500">Assigned Tasks</div>
              <div className="text-lg font-black text-slate-900 mt-0.5">{member.stats.totalAssignedTasks}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[10px] font-mono uppercase text-emerald-700">Task Completion</div>
              <div className="text-lg font-black text-emerald-700 mt-0.5">{completionRate}%</div>
            </div>
            <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200">
              <div className="text-[10px] font-mono uppercase text-[#FF6200]">Current Workload</div>
              <div className="text-lg font-black text-[#FF6200] mt-0.5">{member.stats.currentWorkload}</div>
            </div>
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
              <div className="text-[10px] font-mono uppercase text-blue-700">Bugs Assigned</div>
              <div className="text-lg font-black text-blue-700 mt-0.5">{member.stats.totalBugsAssigned}</div>
            </div>
            <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200">
              <div className="text-[10px] font-mono uppercase text-purple-700">Bugs Reported</div>
              <div className="text-lg font-black text-purple-700 mt-0.5">{member.stats.totalBugsReported}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[10px] font-mono uppercase text-emerald-700">Bug Resolution</div>
              <div className="text-lg font-black text-emerald-700 mt-0.5">{resolutionRate}%</div>
            </div>
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
              <div className="text-[10px] font-mono uppercase text-rose-700">Rejected / Reopened</div>
              <div className="text-lg font-black text-rose-700 mt-0.5">
                {member.stats.bugsRejected} / {member.stats.bugsReopened}
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Department</label>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Project</label>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Task Status</label>
              <select
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
              >
                <option value="ALL">All Task Statuses</option>
                <option value="PENDING">Pending / To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="COMPLETED">Completed</option>
                <option value="CLOSED">Closed</option>
                <option value="REOPENED">Reopened</option>
                <option value="ON_HOLD">On Hold / Blocked</option>
                {taskCats.rejected > 0 && <option value="REJECTED">Rejected</option>}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Bug Status</label>
                <select
                  value={bugStatusFilter}
                  onChange={(e) => setBugStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800"
                >
                  <option value="ALL">All Bug Statuses</option>
                  <option value="NEW">New</option>
                  <option value="OPEN">Open</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="READY_FOR_TESTING">Ready for Testing</option>
                  <option value="IN_TESTING">In Testing</option>
                  <option value="PASSED">Passed / Resolved</option>
                  <option value="FAILED">Failed</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="CLOSED">Closed</option>
                  <option value="REOPENED">Reopened</option>
                </select>
              </div>
              {(startDate ||
                endDate ||
                deptFilter !== "ALL" ||
                projectFilter !== "ALL" ||
                taskStatusFilter !== "ALL" ||
                bugStatusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setDeptFilter("ALL");
                    setProjectFilter("ALL");
                    setTaskStatusFilter("ALL");
                    setBugStatusFilter("ALL");
                  }}
                  title="Reset filters"
                  className="p-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-[#FF6200] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Section Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => setSectionTab("tasks")}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                sectionTab === "tasks"
                  ? "bg-orange-50 text-[#FF6200] border border-orange-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Task Analytics ({memberTasks.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab("bugs")}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                sectionTab === "bugs"
                  ? "bg-red-50 text-red-600 border border-red-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Bug className="w-3.5 h-3.5" />
              <span>Bugs &amp; Defects ({memberBugs.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab("qa")}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                sectionTab === "qa"
                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>QA Tickets ({memberQATickets.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab("activity")}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                sectionTab === "activity"
                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Activity History ({memberActivities.length})</span>
            </button>
          </div>

          {/* TAB 1: TASK ANALYTICS */}
          {sectionTab === "tasks" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                {[
                  { key: "ALL", label: "Assigned", count: taskCats.assigned },
                  { key: "PENDING", label: "Pending", count: taskCats.pending },
                  { key: "IN_PROGRESS", label: "In Progress", count: taskCats.inProgress },
                  { key: "IN_REVIEW", label: "In Review", count: taskCats.inReview },
                  { key: "COMPLETED", label: "Completed", count: taskCats.completed },
                  { key: "CLOSED", label: "Closed", count: taskCats.closed },
                  { key: "REOPENED", label: "Reopened", count: taskCats.reopened },
                  { key: "ON_HOLD", label: "On Hold", count: taskCats.onHold },
                  ...(taskCats.rejected > 0 ? [{ key: "REJECTED", label: "Rejected", count: taskCats.rejected }] : []),
                ].map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setTaskStatusFilter(taskStatusFilter === cat.key ? "ALL" : cat.key)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      taskStatusFilter === cat.key
                        ? "bg-orange-50 border-[#FF6200]"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="text-[10px] font-mono uppercase text-slate-500 truncate">{cat.label}</div>
                    <div className="text-base font-black text-slate-900 mt-0.5">{cat.count}</div>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3">Task ID</th>
                        <th className="py-2.5 px-3">Title &amp; Description</th>
                        <th className="py-2.5 px-3">Project</th>
                        <th className="py-2.5 px-3">Assigned By</th>
                        <th className="py-2.5 px-3">Assigned To</th>
                        <th className="py-2.5 px-3">Assigned / Deadline</th>
                        <th className="py-2.5 px-3">Priority</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Completed</th>
                        <th className="py-2.5 px-3">Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {memberTasks.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-10 text-center text-slate-400">
                            No tasks match the current filters for this member.
                          </td>
                        </tr>
                      ) : (
                        memberTasks.map((t) => (
                          <tr
                            key={t.id}
                            onClick={() => setSelectedTask(t)}
                            className="hover:bg-orange-50/30 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-3 font-mono font-bold text-[#FF6200] whitespace-nowrap">
                              {t.taskKey}
                            </td>
                            <td className="py-2.5 px-3 max-w-xs">
                              <div className="font-bold text-slate-900 truncate">{t.title}</div>
                              {t.description && (
                                <div className="text-[10px] text-slate-500 truncate">{t.description}</div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">{t.projectName}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                              {t.assignedBy?.name || "System"}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                              {t.assignees?.map((a: any) => a.name).join(", ") || "Unassigned"}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[10px] text-slate-500">
                              <div>{formatDate(t.assignedDate)}</div>
                              <div>Due: {t.deadline ? formatDate(t.deadline) : "—"}</div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-bold">{t.priority}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase">
                                {t.status?.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[10px] text-slate-500">
                              {t.completionDate ? formatDate(t.completionDate) : "—"}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[10px] text-slate-500">
                              {t.commentsCount}c &bull; {t.attachmentsCount}f &bull; {t.history?.length || 0}h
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

          {/* TAB 2: MEMBER BUGS */}
          {sectionTab === "bugs" && (
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Bug ID</th>
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Reported By</th>
                      <th className="py-2.5 px-3">Assigned Dev</th>
                      <th className="py-2.5 px-3">Priority / Severity</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Reported Date</th>
                      <th className="py-2.5 px-3">Rejection / Fail Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberBugs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-slate-400">
                          No bugs match the current filters for this member.
                        </td>
                      </tr>
                    ) : (
                      memberBugs.map((b) => (
                        <tr
                          key={b.id}
                          onClick={() => setSelectedBug(b)}
                          className="hover:bg-red-50/30 cursor-pointer transition-colors"
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-red-600 whitespace-nowrap">
                            {b.bugKey}
                          </td>
                          <td className="py-2.5 px-3 max-w-xs">
                            <div className="font-bold text-slate-900 truncate">{b.title}</div>
                            <div className="text-[10px] text-slate-500 truncate">{b.projectName}</div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{b.reportedBy?.name || "—"}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {b.assignedDeveloper?.name || "Unassigned"}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px]">
                            {b.priority} / {b.severity}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase">
                              {b.status?.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-[10px] text-slate-500">
                            {formatDateTime(b.reportedDate)}
                          </td>
                          <td className="py-2.5 px-3 max-w-xs truncate text-rose-600 text-[11px]">
                            {b.rejectionReason || b.failureReason || "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: QA TICKETS */}
          {sectionTab === "qa" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {memberQATickets.length === 0 ? (
                <div className="col-span-full py-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                  No QA test tickets associated with this member.
                </div>
              ) : (
                memberQATickets.map((qt) => (
                  <div key={qt.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-600">{qt.ticketKey}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold">
                        {qt.status}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900">{qt.title}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-2">{qt.description}</div>
                    <div className="text-[10px] text-slate-400 pt-1">
                      Project: {qt.project?.name || "—"} &bull; {formatDate(qt.startDate)} – {formatDate(qt.endDate)}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: ACTIVITY HISTORY */}
          {sectionTab === "activity" && (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {memberActivities.length === 0 ? (
                <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                  No task or bug activity recorded for the selected filters.
                </div>
              ) : (
                memberActivities.map((act) => (
                  <div
                    key={act.id}
                    onClick={() => {
                      if (act.entityType === "TASK") setSelectedTask(act.entityRef);
                      else setSelectedBug(act.entityRef);
                    }}
                    className="p-3 rounded-xl bg-white border border-slate-200 hover:border-[#FF6200] cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#FF6200]">{act.entityLabel}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 font-mono">
                          {act.action}
                        </span>
                      </div>
                      <div className="text-slate-700 mt-0.5 truncate">{act.description}</div>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                      {formatDateTime(act.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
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
    </>
  );
}
