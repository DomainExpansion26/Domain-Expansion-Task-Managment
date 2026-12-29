export type Role =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "HR_ADMIN"
  | "MANAGER"
  | "TEAM_LEAD"
  | "MEMBER"
  | "QA"
  // Backward compatibility aliases
  | "PROJECT_MANAGER"
  | "TEAM_MEMBER"
  | "TEAM_LEADER";

export type Permission =
  | "superadmin.access"
  | "admin.overview.view"
  | "admin.projects.manage"
  | "admin.tasks.manage"
  | "admin.departments.manage"
  | "admin.performance.view"
  | "admin.bugs.view"
  | "admin.members.manage"
  | "admin.roles.manage"
  | "admin.hierarchy.manage"
  | "admin.settings.manage"
  | "admin.audit.view"
  | "settings.manage"
  | "hrms.access"
  | "hrms.punch"
  | "hrms.leave.apply"
  | "hrms.leave.approve"
  | "hrms.attendance.view"
  | "hrms.attendance.manage"
  | "hrms.reports.view"
  | "hradmin.access"
  | "project.view"
  | "project.create"
  | "project.update"
  | "project.delete"
  | "task.view"
  | "task.create"
  | "task.update"
  | "task.delete"
  | "task.assign"
  | "task.relations.manage"
  | "comment.create"
  | "sprint.manage"
  | "qa.ticket.view"
  | "qa.ticket.create"
  | "qa.ticket.update"
  | "qa.ticket.delete"
  | "qa.bug.view"
  | "qa.bug.create"
  | "qa.bug.update"
  | "qa.bug.delete"
  | "user.invite"
  | "user.manage"
  | "ai.use"
  | "ai.manage";

export interface AdminCapabilityMeta {
  key: Permission;
  label: string;
  description: string;
}

export const ADMIN_CAPABILITIES: AdminCapabilityMeta[] = [
  {
    key: "admin.overview.view",
    label: "Org Overview & Charts",
    description: "View organization-wide KPIs, charts, and workflow telemetry",
  },
  {
    key: "admin.projects.manage",
    label: "Manage All Projects",
    description: "View, create, edit, and assign managers & team members across all projects",
  },
  {
    key: "admin.tasks.manage",
    label: "Manage All Tasks & Approvals",
    description: "View all org tasks, reassign owners, approve reopen/leave requests & view vault files",
  },
  {
    key: "admin.departments.manage",
    label: "Departments & Teams",
    description: "Create organization departments and assign members to departments",
  },
  {
    key: "admin.performance.view",
    label: "Team Performance Reports",
    description: "View individual member productivity, tasks, and workload analytics",
  },
  {
    key: "admin.bugs.view",
    label: "Bug & Rejected Bug Analytics",
    description: "Inspect company-wide bug stats and rejected bug accountability ledger",
  },
  {
    key: "admin.members.manage",
    label: "Manage Team Members",
    description: "Add, edit, or deactivate members & assign reporting lines (excludes Super Admin roles)",
  },
  {
    key: "project.create",
    label: "Project Creation Access",
    description: "Authorize creating new projects in the workspace",
  },
  {
    key: "hradmin.access",
    label: "HR Admin Operations",
    description: "Manage attendance corrections, leaves, payroll, and HR employee directory",
  },
  {
    key: "admin.audit.view",
    label: "Security Audit Trail",
    description: "View immutable system logs for task actions, role grants, and administrative changes",
  },
];

export const DEFAULT_ADMIN_PERMISSIONS: Permission[] = [
  "admin.overview.view",
  "admin.projects.manage",
  "admin.tasks.manage",
  "admin.performance.view",
  "admin.bugs.view",
];

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  SUPER_ADMIN: [
    "superadmin.access",
    "admin.overview.view",
    "admin.projects.manage",
    "admin.tasks.manage",
    "admin.departments.manage",
    "admin.performance.view",
    "admin.bugs.view",
    "admin.members.manage",
    "admin.roles.manage",
    "admin.hierarchy.manage",
    "admin.settings.manage",
    "admin.audit.view",
    "settings.manage",
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "hrms.attendance.manage",
    "hrms.reports.view",
    "hradmin.access",
    "project.view",
    "project.create",
    "project.update",
    "project.delete",
    "task.view",
    "task.create",
    "task.update",
    "task.delete",
    "task.assign",
    "task.relations.manage",
    "comment.create",
    "sprint.manage",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.ticket.update",
    "qa.ticket.delete",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "qa.bug.delete",
    "user.invite",
    "user.manage",
    "ai.use",
    "ai.manage",
  ],
  ADMIN: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "hrms.reports.view",
    "project.view",
    "project.create",
    "project.update",
    "task.view",
    "task.create",
    "task.update",
    "task.delete",
    "task.assign",
    "task.relations.manage",
    "comment.create",
    "sprint.manage",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.ticket.update",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "user.invite",
    "ai.use",
  ],
  HR_ADMIN: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "hrms.attendance.manage",
    "hrms.reports.view",
    "hradmin.access",
    "project.view",
    "task.view",
    "comment.create",
    "user.invite",
    "ai.use",
  ],
  MANAGER: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "project.view",
    "project.create",
    "project.update",
    "task.view",
    "task.create",
    "task.update",
    "task.delete",
    "task.assign",
    "task.relations.manage",
    "comment.create",
    "sprint.manage",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "user.invite",
    "ai.use",
  ],
  PROJECT_MANAGER: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "project.view",
    "project.create",
    "project.update",
    "task.view",
    "task.create",
    "task.update",
    "task.delete",
    "task.assign",
    "task.relations.manage",
    "comment.create",
    "sprint.manage",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "user.invite",
    "ai.use",
  ],
  TEAM_LEAD: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.leave.approve",
    "hrms.attendance.view",
    "project.view",
    "task.view",
    "task.create",
    "task.update",
    "task.assign",
    "task.relations.manage",
    "comment.create",
    "sprint.manage",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.ticket.update",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "user.invite",
    "ai.use",
  ],
  QA: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.attendance.view",
    "project.view",
    "task.view",
    "comment.create",
    "qa.ticket.view",
    "qa.ticket.create",
    "qa.ticket.update",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "ai.use",
  ],
  MEMBER: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.attendance.view",
    "project.view",
    "task.view",
    "task.create",
    "task.update",
    "comment.create",
    "qa.ticket.view",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "ai.use",
  ],
  TEAM_MEMBER: [
    "hrms.access",
    "hrms.punch",
    "hrms.leave.apply",
    "hrms.attendance.view",
    "project.view",
    "task.view",
    "task.create",
    "task.update",
    "comment.create",
    "qa.ticket.view",
    "qa.bug.view",
    "qa.bug.create",
    "qa.bug.update",
    "ai.use",
  ],
};

export function normalizeRole(role?: string): Role {
  if (!role) return "MEMBER";
  const r = role.toUpperCase().trim().replace(/\s+/g, "_");
  if (r === "PROJECT_MANAGER") return "MANAGER";
  if (r === "TEAM_MEMBER") return "MEMBER";
  if (r === "TEAM_LEADER") return "TEAM_LEAD";
  return r as Role;
}

export function hasPermission(role: string, permission: Permission): boolean {
  const normalized = normalizeRole(role);
  const permissions = ROLE_PERMISSIONS[normalized] || ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

export function parseAdminPermissions(raw?: string | string[] | null): Permission[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((p): p is Permission => typeof p === "string");
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p): p is Permission => typeof p === "string") : [];
  } catch {
    return [];
  }
}

export function getEffectivePermissions(
  user?: { role?: string; canCreateProject?: boolean; adminPermissions?: string | string[] | null } | null
): Permission[] {
  if (!user) return [];
  const norm = normalizeRole(user.role);
  if (norm === "SUPER_ADMIN") {
    return [...(ROLE_PERMISSIONS.SUPER_ADMIN || [])];
  }
  const set = new Set<Permission>(ROLE_PERMISSIONS[norm] || []);
  if (user.canCreateProject) set.add("project.create");
  for (const perm of parseAdminPermissions(user.adminPermissions)) {
    set.add(perm);
  }
  return Array.from(set);
}

export function hasEffectivePermission(user: any, permission: Permission): boolean {
  if (!user) return false;
  if (typeof user === "string") return hasPermission(user, permission);
  return getEffectivePermissions(user).includes(permission);
}

export function hasAnyAdminPanelAccess(user: any): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  const eff = getEffectivePermissions(user);
  return eff.some((p) => p.startsWith("admin."));
}

export function isSuperAdmin(roleOrUser?: string | { role?: string } | null): boolean {
  const role = typeof roleOrUser === "object" ? roleOrUser?.role : roleOrUser;
  return normalizeRole(role) === "SUPER_ADMIN";
}

/**
 * Checks if a user is permitted to create projects.
 * Super Admin always has full access; other users must have canCreateProject granted by Super Admin.
 */
export function canUserCreateProject(user?: { role?: string; canCreateProject?: boolean } | null): boolean {
  if (!user) return false;
  if (isSuperAdmin(user.role)) return true;
  return Boolean(user.canCreateProject);
}

export function isAdminOrSuper(roleOrUser?: string | { role?: string } | null): boolean {
  const role = typeof roleOrUser === "object" ? roleOrUser?.role : roleOrUser;
  const norm = normalizeRole(role);
  return norm === "SUPER_ADMIN" || norm === "ADMIN";
}

export function isHRAdmin(roleOrUser?: any): boolean {
  const role = typeof roleOrUser === "object" ? roleOrUser?.role : roleOrUser;
  const norm = normalizeRole(role);
  if (norm === "HR_ADMIN" || norm === "SUPER_ADMIN") return true;
  if (typeof roleOrUser === "object" && hasEffectivePermission(roleOrUser, "hradmin.access")) return true;
  return false;
}

export function isManager(roleOrUser?: string | { role?: string } | null): boolean {
  const role = typeof roleOrUser === "object" ? roleOrUser?.role : roleOrUser;
  const norm = normalizeRole(role);
  return norm === "MANAGER" || norm === "ADMIN" || norm === "SUPER_ADMIN";
}

export function isTeamLead(role?: string): boolean {
  const norm = normalizeRole(role);
  return norm === "TEAM_LEAD" || norm === "MANAGER" || norm === "ADMIN" || norm === "SUPER_ADMIN";
}

export function isQA(role?: string): boolean {
  const norm = normalizeRole(role);
  return norm === "QA" || norm === "ADMIN" || norm === "SUPER_ADMIN";
}

export type ProjectRole =
  | "PROJECT_MANAGER"
  | "TEAM_LEAD"
  | "DEVELOPER"
  | "DESIGNER"
  | "TESTER"
  | "MARKETING_INTERN"
  | "MEMBER"
  | "OTHER";

export const PROJECT_ROLES: ProjectRole[] = [
  "PROJECT_MANAGER",
  "TEAM_LEAD",
  "DEVELOPER",
  "DESIGNER",
  "TESTER",
  "MARKETING_INTERN",
  "MEMBER",
  "OTHER",
];

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  PROJECT_MANAGER: "Project Manager",
  TEAM_LEAD: "Team Lead",
  DEVELOPER: "Developer",
  DESIGNER: "Designer",
  TESTER: "Tester / QA",
  MARKETING_INTERN: "Marketing Intern",
  MEMBER: "Member",
  OTHER: "Contributor",
};

export function normalizeProjectRole(role?: string): ProjectRole {
  if (!role) return "MEMBER";
  const r = role.toUpperCase().trim().replace(/\s+/g, "_");
  if (r === "LEAD") return "TEAM_LEAD";
  if (r === "MARKETING" || r === "INTERN" || r === "MARKETING_INTERN") return "MARKETING_INTERN";
  if (PROJECT_ROLES.includes(r as ProjectRole)) return r as ProjectRole;
  return "MEMBER";
}

/**
 * Checks if a user has active HRMS access
 */
export function isHRMSActive(user: any): boolean {
  if (!user) return false;
  if (isSuperAdmin(user.role) || isHRAdmin(user.role)) return true;
  if (!user.hrProfile) return false;
  const status = user.hrProfile.status?.toUpperCase();
  return status === "ACTIVE" || status === "PROBATION";
}
