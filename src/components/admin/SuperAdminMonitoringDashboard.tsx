"use client";

import React, { useMemo, useState } from "react";
import {
  Users,
  Building2,
  CheckSquare,
  Clock,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  Bug,
  AlertTriangle,
  XCircle,
  Search,
  Eye,
  X,
  TrendingUp,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { MemberPerformanceModal } from "@/components/admin/MemberPerformanceModal";
import { SuperAdminBugDetailModal } from "@/components/admin/SuperAdminBugDetailModal";
import { SuperAdminTaskDetailModal } from "@/components/admin/SuperAdminTaskDetailModal";
import { formatDate, formatDateTime, getInitials, getAvatarGradient } from "@/lib/utils";

export interface MonitoringData {
  overviewStats: Record<string, number>;
  members: any[];
  tasks: any[];
  bugs: any[];
  rejectedBugs: any[];
  qaTickets: any[];
  departments: string[];
  projects: any[];
}

interface SuperAdminMonitoringDashboardProps {
  section: "overview" | "team-performance" | "bugs-analytics" | "rejected-bugs";
  data: MonitoringData | null;
  loading: boolean;
  onNavigateTab: (tab: any) => void;
  onRefresh: () => void;
}

export function SuperAdminMonitoringDashboard({
  section,
  data,
  loading,
  onNavigateTab,
  onRefresh,
}: SuperAdminMonitoringDashboardProps) {
  const [drilldown, setDrilldown] = useState<{
    title: string;
    type: "TASKS" | "BUGS";
    items: any[];
  } | null>(null);

  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [selectedBug, setSelectedBug] = useState<any | null>(null);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);

  // Team Performance filters
  const [memberSearch, setMemberSearch] = useState("");
  const [memberDeptFilter, setMemberDeptFilter] = useState("ALL");
  const [memberRoleFilter, setMemberRoleFilter] = useState("ALL");

  // Bugs Analytics filters
  const [bugSearch, setBugSearch] = useState("");
  const [bugStatusFilter, setBugStatusFilter] = useState("ALL");
  const [bugPriorityFilter, setBugPriorityFilter] = useState("ALL");
  const [bugDeptFilter, setBugDeptFilter] = useState("ALL");
  const [bugProjectFilter, setBugProjectFilter] = useState("ALL");

  // Rejected Bugs filters
  const [rejectedSearch, setRejectedSearch] = useState("");
  const [rejectedDeptFilter, setRejectedDeptFilter] = useState("ALL");

  const stats = data?.overviewStats || {};
  const members = data?.members || [];
  const tasks = data?.tasks || [];
  const bugs = data?.bugs || [];
  const rejectedBugs = data?.rejectedBugs || [];
  const departments = data?.departments || [];
  const projects = data?.projects || [];
  const qaTickets = data?.qaTickets || [];

  const openTaskDrilldown = (title: string, predicate: (t: any) => boolean) => {
    setDrilldown({
      title,
      type: "TASKS",
      items: tasks.filter(predicate),
    });
  };

  const openBugDrilldown = (title: string, predicate: (b: any) => boolean) => {
    setDrilldown({
      title,
      type: "BUGS",
      items: bugs.filter(predicate),
    });
  };

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (memberDeptFilter !== "ALL" && m.department !== memberDeptFilter) return false;
      if (memberRoleFilter !== "ALL" && m.role !== memberRoleFilter) return false;
      if (memberSearch.trim()) {
        const q = memberSearch.toLowerCase();
        if (
          !m.name.toLowerCase().includes(q) &&
          !m.email.toLowerCase().includes(q) &&
          !m.employeeId?.toLowerCase().includes(q) &&
          !m.designation?.toLowerCase().includes(q) &&
          !m.department?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [members, memberSearch, memberDeptFilter, memberRoleFilter]);

  const filteredBugs = useMemo(() => {
    return bugs.filter((b) => {
      if (bugStatusFilter !== "ALL") {
        if (bugStatusFilter === "REOPENED") {
          if (!b.wasReopened) return false;
        } else if (bugStatusFilter === "PENDING") {
          if (!["NEW", "OPEN", "ASSIGNED", "PENDING"].includes(b.status)) return false;
        } else if (bugStatusFilter === "OPEN_GROUP") {
          if (!["NEW", "OPEN", "ASSIGNED"].includes(b.status)) return false;
        } else if (bugStatusFilter === "UNDER_QA") {
          if (!["READY_FOR_TESTING", "IN_TESTING"].includes(b.status)) return false;
        } else if (b.status !== bugStatusFilter) {
          return false;
        }
      }
      if (bugPriorityFilter !== "ALL" && b.priority !== bugPriorityFilter) return false;
      if (bugProjectFilter !== "ALL" && b.projectId !== bugProjectFilter) return false;
      if (
        bugDeptFilter !== "ALL" &&
        b.reporterDepartment !== bugDeptFilter &&
        b.developerDepartment !== bugDeptFilter
      ) {
        return false;
      }
      if (bugSearch.trim()) {
        const q = bugSearch.toLowerCase();
        if (
          !b.bugKey?.toLowerCase().includes(q) &&
          !b.title?.toLowerCase().includes(q) &&
          !b.reportedBy?.name?.toLowerCase().includes(q) &&
          !b.assignedDeveloper?.name?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [bugs, bugSearch, bugStatusFilter, bugPriorityFilter, bugDeptFilter, bugProjectFilter]);

  const filteredRejectedBugs = useMemo(() => {
    return rejectedBugs.filter((b) => {
      if (rejectedDeptFilter !== "ALL" && b.reporterDepartment !== rejectedDeptFilter) return false;
      if (rejectedSearch.trim()) {
        const q = rejectedSearch.toLowerCase();
        if (
          !b.bugKey?.toLowerCase().includes(q) &&
          !b.title?.toLowerCase().includes(q) &&
          !b.reportedBy?.name?.toLowerCase().includes(q) &&
          !b.rejectedBy?.name?.toLowerCase().includes(q) &&
          !b.rejectionReason?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [rejectedBugs, rejectedSearch, rejectedDeptFilter]);

  if (loading && !data) {
    return (
      <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500">
        Loading Super Admin company-wide performance telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* SECTION 1: OVERVIEW DASHBOARD (17 Clickable Statistics Cards) */}
      {section === "overview" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#FF6200]" />
                <span>Company-Wide Performance &amp; Workflow Telemetry</span>
              </h2>
              <p className="text-xs text-slate-500">
                Click any statistic card below to inspect the underlying database records.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#FF6200] text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#FF6200]" />
              <span>Refresh Metrics</span>
            </button>
          </div>

          {/* Organization & Task Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab("team-performance")}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6200] text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Total Team Members</span>
                <Users className="w-4 h-4 text-[#FF6200]" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5">{stats.totalMembers ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab("team-performance")}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6200] text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Total Departments</span>
                <Building2 className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-blue-600 mt-1.5">{stats.totalDepartments ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => openTaskDrilldown("Total Assigned Tasks", (t) => t.assignees?.length > 0)}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6200] text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Total Assigned Tasks</span>
                <CheckSquare className="w-4 h-4 text-slate-700" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5">{stats.totalAssignedTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() =>
                openTaskDrilldown("Pending Tasks", (t) => ["TODO", "PENDING", "NEW", "OPEN"].includes(t.status))
              }
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Pending Tasks</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-amber-600 mt-1.5">{stats.pendingTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => openTaskDrilldown("In Progress Tasks", (t) => t.status === "IN_PROGRESS")}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>In Progress Tasks</span>
                <RefreshCw className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-blue-600 mt-1.5">{stats.inProgressTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() =>
                openTaskDrilldown("In Review Tasks", (t) => ["IN_REVIEW", "READY_FOR_TESTING"].includes(t.status))
              }
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-purple-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>In Review Tasks</span>
                <Eye className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-purple-600 mt-1.5">{stats.inReviewTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => openTaskDrilldown("Completed Tasks", (t) => ["COMPLETED", "DONE"].includes(t.status))}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Completed Tasks</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 mt-1.5">{stats.completedTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => openTaskDrilldown("Closed Tasks", (t) => t.status === "CLOSED")}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Closed Tasks</span>
                <ShieldCheck className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-2xl font-black text-slate-700 mt-1.5">{stats.closedTasks ?? 0}</div>
            </button>

            <button
              type="button"
              onClick={() => openTaskDrilldown("Reopened Tasks", (t) => Boolean(t.reopened))}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-orange-400 text-left shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                <span>Reopened Tasks</span>
                <RotateCcw className="w-4 h-4 text-[#FF6200]" />
              </div>
              <div className="text-2xl font-black text-[#FF6200] mt-1.5">{stats.reopenedTasks ?? 0}</div>
            </button>
          </div>

          {/* Bug & QA Cards */}
          <div>
            <h3 className="text-xs font-mono font-bold uppercase text-slate-500 mb-3">
              QA &amp; Defect Tracking Statistics (Click Any Card for Records)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => openBugDrilldown("Total Bugs Reported", () => true)}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-red-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Total Bugs Reported</span>
                  <Bug className="w-4 h-4 text-red-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1.5">{stats.totalBugsReported ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  openBugDrilldown("Open Bugs", (b) => ["NEW", "OPEN", "ASSIGNED"].includes(b.status))
                }
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-sky-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Open Bugs (New / Open)</span>
                  <AlertTriangle className="w-4 h-4 text-sky-600" />
                </div>
                <div className="text-2xl font-black text-sky-600 mt-1.5">{stats.openBugs ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() => openBugDrilldown("Bugs In Progress", (b) => b.status === "IN_PROGRESS")}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Bugs In Progress</span>
                  <RefreshCw className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-2xl font-black text-blue-600 mt-1.5">{stats.bugsInProgress ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  openBugDrilldown("Bugs Under QA", (b) => ["READY_FOR_TESTING", "IN_TESTING"].includes(b.status))
                }
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-purple-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Bugs Under QA</span>
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-2xl font-black text-purple-600 mt-1.5">{stats.bugsUnderQA ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() => openBugDrilldown("Resolved Bugs (Passed)", (b) => b.status === "PASSED")}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Resolved Bugs</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-emerald-600 mt-1.5">{stats.resolvedBugs ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() => openBugDrilldown("Closed Bugs", (b) => b.status === "CLOSED")}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Closed Bugs</span>
                  <ShieldCheck className="w-4 h-4 text-slate-600" />
                </div>
                <div className="text-2xl font-black text-slate-700 mt-1.5">{stats.closedBugs ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() => openBugDrilldown("Rejected Bugs", (b) => b.status === "REJECTED")}
                className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200 hover:border-rose-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-rose-700">
                  <span>Rejected Bugs</span>
                  <XCircle className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-2xl font-black text-rose-600 mt-1.5">{stats.rejectedBugs ?? 0}</div>
              </button>

              <button
                type="button"
                onClick={() => openBugDrilldown("Reopened Bugs", (b) => Boolean(b.wasReopened))}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-400 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-500">
                  <span>Reopened Bugs</span>
                  <RotateCcw className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-black text-amber-600 mt-1.5">{stats.reopenedBugs ?? 0}</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ALL TEAM MEMBERS – INDIVIDUAL PERFORMANCE */}
      {section === "team-performance" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search member, ID, designation, department..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#FF6200]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={memberDeptFilter}
                onChange={(e) => setMemberDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={memberRoleFilter}
                onChange={(e) => setMemberRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium"
              >
                <option value="ALL">All Roles</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="TEAM_LEAD">Team Lead</option>
                <option value="QA">QA</option>
                <option value="MEMBER">Member</option>
                <option value="HR_ADMIN">HR Admin</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-3">Department &amp; Role</th>
                    <th className="py-3 px-3">Status &amp; Joined</th>
                    <th className="py-3 px-3 text-center">Assigned</th>
                    <th className="py-3 px-3 text-center">Pending</th>
                    <th className="py-3 px-3 text-center">In Prog</th>
                    <th className="py-3 px-3 text-center">In Rev</th>
                    <th className="py-3 px-3 text-center">Done</th>
                    <th className="py-3 px-3 text-center">Closed</th>
                    <th className="py-3 px-3 text-center">Reopen</th>
                    <th className="py-3 px-3 text-center">Bugs (Rep/Asg)</th>
                    <th className="py-3 px-3 text-center">Res / Rej / Reop</th>
                    <th className="py-3 px-3 text-center">Workload</th>
                    <th className="py-3 px-3 text-right">Last Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedMember(m)}
                      className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          {m.avatarUrl ? (
                            <img
                              src={m.avatarUrl}
                              alt={m.name}
                              className="w-8 h-8 rounded-xl object-cover border border-slate-200"
                            />
                          ) : (
                            <div
                              className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${getAvatarGradient(
                                m.name
                              )} text-[11px] font-bold text-white flex items-center justify-center`}
                            >
                              {getInitials(m.name)}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{m.name}</div>
                            <div className="text-[10px] font-mono text-slate-500">
                              {m.employeeId} &bull; {m.designation}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{m.department}</div>
                        <div className="text-[10px] text-[#FF6200] font-mono font-bold">
                          {m.role?.replace(/_/g, " ")}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[10px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            m.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                          }`}
                        >
                          {m.accountStatus}
                        </span>
                        <div className="text-slate-400 mt-0.5">{formatDate(m.joiningDate)}</div>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-900">
                        {m.stats.totalAssignedTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-amber-600 font-semibold">
                        {m.stats.pendingTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-blue-600 font-semibold">
                        {m.stats.inProgressTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-purple-600 font-semibold">
                        {m.stats.inReviewTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-emerald-600 font-semibold">
                        {m.stats.completedTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-600 font-semibold">
                        {m.stats.closedTasks}
                      </td>
                      <td className="py-3 px-3 text-center text-[#FF6200] font-semibold">
                        {m.stats.reopenedTasks}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {m.stats.totalBugsReported} / {m.stats.totalBugsAssigned}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px]">
                        <span className="text-emerald-600">{m.stats.bugsResolved}</span> /{" "}
                        <span className="text-rose-600">{m.stats.bugsRejected}</span> /{" "}
                        <span className="text-amber-600">{m.stats.bugsReopened}</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[#FF6200] font-bold">
                          {m.stats.currentWorkload}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap text-[10px] text-slate-500">
                        {m.lastActivity ? formatDateTime(m.lastActivity) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: COMPLETE BUG TRACKING SYSTEM */}
      {section === "bugs-analytics" && (
        <div className="space-y-4">
          {/* 13 Bug Statistic Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {[
              { key: "ALL", label: "Total Reported", val: stats.totalBugsReported ?? 0, color: "text-slate-900" },
              { key: "OPEN_GROUP", label: "Open", val: stats.openBugs ?? 0, color: "text-sky-600" },
              { key: "PENDING", label: "Pending", val: stats.pendingBugs ?? 0, color: "text-amber-600" },
              { key: "IN_PROGRESS", label: "In Progress", val: stats.bugsInProgress ?? 0, color: "text-blue-600" },
              { key: "UNDER_QA", label: "Under QA", val: stats.bugsUnderQA ?? 0, color: "text-purple-600" },
              { key: "PASSED", label: "Resolved", val: stats.resolvedBugs ?? 0, color: "text-emerald-600" },
              { key: "CLOSED", label: "Closed", val: stats.closedBugs ?? 0, color: "text-slate-700" },
              { key: "REJECTED", label: "Rejected", val: stats.rejectedBugs ?? 0, color: "text-rose-600" },
              { key: "REOPENED", label: "Reopened", val: stats.reopenedBugs ?? 0, color: "text-orange-600" },
            ].map((card) => (
              <button
                key={card.key}
                type="button"
                onClick={() => setBugStatusFilter(bugStatusFilter === card.key ? "ALL" : card.key)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  bugStatusFilter === card.key
                    ? "bg-orange-50/60 border-[#FF6200]"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="text-[10px] font-mono uppercase text-slate-500 truncate">{card.label}</div>
                <div className={`text-lg font-black mt-0.5 ${card.color}`}>{card.val}</div>
              </button>
            ))}

            {[
              { key: "CRITICAL", label: "Critical", val: stats.criticalBugs ?? 0, color: "text-red-600" },
              { key: "HIGH", label: "High Prio", val: stats.highPriorityBugs ?? 0, color: "text-orange-600" },
              { key: "MEDIUM", label: "Medium Prio", val: stats.mediumPriorityBugs ?? 0, color: "text-amber-600" },
              { key: "LOW", label: "Low Prio", val: stats.lowPriorityBugs ?? 0, color: "text-emerald-600" },
            ].map((pcard) => (
              <button
                key={pcard.key}
                type="button"
                onClick={() => setBugPriorityFilter(bugPriorityFilter === pcard.key ? "ALL" : pcard.key)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  bugPriorityFilter === pcard.key
                    ? "bg-red-50/60 border-red-500"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="text-[10px] font-mono uppercase text-slate-500 truncate">{pcard.label}</div>
                <div className={`text-lg font-black mt-0.5 ${pcard.color}`}>{pcard.val}</div>
              </button>
            ))}
          </div>

          {/* Bug Filter Toolbar */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Bug ID, title, reporter, developer..."
                value={bugSearch}
                onChange={(e) => setBugSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
            <select
              value={bugDeptFilter}
              onChange={(e) => setBugDeptFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={bugProjectFilter}
              onChange={(e) => setBugProjectFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Complete Bug Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-3">Bug ID</th>
                    <th className="py-3 px-3">Title &amp; Description</th>
                    <th className="py-3 px-3">Reported By (Dept)</th>
                    <th className="py-3 px-3">Assigned Dev (Dept)</th>
                    <th className="py-3 px-3">Priority / Sev</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">QA Member</th>
                    <th className="py-3 px-3">Dates (Rep / Res)</th>
                    <th className="py-3 px-3">Artifacts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBugs.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedBug(b)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-red-600 whitespace-nowrap">{b.bugKey}</td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-bold text-slate-900 truncate">{b.title}</div>
                        <div className="text-[10px] text-slate-500 truncate">{b.description}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{b.reportedBy?.name || "—"}</div>
                        <div className="text-[10px] text-slate-500">{b.reporterDepartment}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">
                          {b.assignedDeveloper?.name || "Unassigned"}
                        </div>
                        <div className="text-[10px] text-slate-500">{b.developerDepartment}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                        {b.priority} / {b.severity}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase">
                          {b.status?.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-700">{b.qaMember?.name || "—"}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-[10px] text-slate-500">
                        <div>{formatDate(b.reportedDate)}</div>
                        <div>{b.resolutionDate ? formatDate(b.resolutionDate) : "—"}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[10px] text-slate-500">
                        {b.commentsCount}c &bull; {b.screenshotsCount}img &bull; {b.attachmentsCount}f
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: REJECTED BUGS – COMPLETE ACCOUNTABILITY SYSTEM */}
      {section === "rejected-bugs" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-600" />
                <span>Rejected Bugs — Accountability &amp; Audit Ledger</span>
              </h2>
              <p className="text-xs text-rose-700 mt-0.5">
                Track who raised each bug, who rejected it, exact rejection timestamp, reason, and whether it was reopened or resubmitted. Click any row for full Reporter &amp; Rejection details.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700">
                Total Rejected: {rejectedBugs.length}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs font-bold text-amber-700">
                Resubmitted: {rejectedBugs.filter((b) => b.wasResubmittedAfterRejection).length}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Bug ID, title, reporter, rejector, reason..."
                value={rejectedSearch}
                onChange={(e) => setRejectedSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
            <select
              value={rejectedDeptFilter}
              onChange={(e) => setRejectedDeptFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <option value="ALL">All Reporter Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-3">Bug ID</th>
                    <th className="py-3 px-3">Bug Title</th>
                    <th className="py-3 px-3">Reported By</th>
                    <th className="py-3 px-3">Rejected By</th>
                    <th className="py-3 px-3">Reporter Department</th>
                    <th className="py-3 px-3">Rejector Role</th>
                    <th className="py-3 px-3">Assigned Developer</th>
                    <th className="py-3 px-3">Rejection Date</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Rejection Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRejectedBugs.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400">
                        No rejected bugs found.
                      </td>
                    </tr>
                  ) : (
                    filteredRejectedBugs.map((b) => (
                      <tr
                        key={b.id}
                        onClick={() => setSelectedBug(b)}
                        className="hover:bg-rose-50/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3 font-mono font-bold text-red-600 whitespace-nowrap">
                          {b.bugKey}
                        </td>
                        <td className="py-3 px-3 max-w-[200px] font-bold text-slate-900 truncate">{b.title}</td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-800">
                          {b.reportedBy?.name || "Unknown"}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-semibold text-rose-700">
                          {b.rejectedBy?.name || "Not Recorded"}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">{b.reporterDepartment}</td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                          {b.rejectedBy?.role?.replace(/_/g, " ") || "—"}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-700">
                          {b.assignedDeveloper?.name || "Unassigned"}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[10px] text-slate-500">
                          {b.rejectionDate ? formatDateTime(b.rejectionDate) : "—"}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-bold">{b.priority}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold uppercase">
                            {b.status?.replace(/_/g, " ")}
                          </span>
                          {b.wasResubmittedAfterRejection && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[9px] font-bold">
                              Resubmitted
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 max-w-xs truncate text-slate-700">
                          {b.rejectionReason || b.failureReason || "No reason recorded"}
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

      {/* Overview Card Drill-Down Modal */}
      <ModalShell
        isOpen={Boolean(drilldown)}
        onClose={() => setDrilldown(null)}
        titleId="sa-drilldown-title"
        maxWidthClass="max-w-5xl"
        roundedClass="rounded-2xl"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 id="sa-drilldown-title" className="text-sm font-bold text-slate-900">
              {drilldown?.title} ({drilldown?.items.length || 0})
            </h2>
            <p className="text-[11px] text-slate-500">Click any record to inspect full details &amp; history</p>
          </div>
          <button
            type="button"
            onClick={() => setDrilldown(null)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          {drilldown?.items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No matching records found.</div>
          ) : drilldown?.type === "TASKS" ? (
            <div className="space-y-2">
              {drilldown.items.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTask(t)}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#FF6200] bg-white cursor-pointer flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#FF6200]">{t.taskKey}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold">
                        {t.status?.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] text-slate-400">{t.projectName}</span>
                    </div>
                    <div className="font-bold text-slate-900 truncate mt-0.5">{t.title}</div>
                  </div>
                  <div className="text-right shrink-0 text-[11px] text-slate-500">
                    <div>{t.assignees?.map((a: any) => a.name).join(", ") || "Unassigned"}</div>
                    <div className="text-[10px]">{formatDate(t.updatedAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {drilldown?.items.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBug(b)}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-red-400 bg-white cursor-pointer flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-red-600">{b.bugKey}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold">
                        {b.status?.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] text-slate-500">{b.priority}</span>
                    </div>
                    <div className="font-bold text-slate-900 truncate mt-0.5">{b.title}</div>
                  </div>
                  <div className="text-right shrink-0 text-[11px] text-slate-500">
                    <div>Dev: {b.assignedDeveloper?.name || "Unassigned"}</div>
                    <div className="text-[10px]">Reporter: {b.reportedBy?.name || "—"}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={() => setDrilldown(null)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </ModalShell>

      <MemberPerformanceModal
        member={selectedMember}
        tasks={tasks}
        bugs={bugs}
        qaTickets={qaTickets}
        projects={projects}
        departments={departments}
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
      />

      <SuperAdminBugDetailModal
        bug={selectedBug}
        isOpen={Boolean(selectedBug)}
        onClose={() => setSelectedBug(null)}
      />

      <SuperAdminTaskDetailModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
      />
    </div>
  );
}
