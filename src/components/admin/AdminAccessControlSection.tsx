"use client";

import React, { useMemo, useState } from "react";
import {
  Shield,
  ShieldCheck,
  Key,
  CheckCircle2,
  XCircle,
  Search,
  UserPlus,
  X,
  Check,
  Sliders,
} from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import {
  ADMIN_CAPABILITIES,
  DEFAULT_ADMIN_PERMISSIONS,
  Permission,
  normalizeRole,
} from "@/lib/permissions";
import { getInitials, getAvatarGradient } from "@/lib/utils";

interface AdminAccessControlSectionProps {
  members: any[];
  currentUser: any;
  onRefresh: () => void;
}

export function AdminAccessControlSection({
  members,
  currentUser,
  onRefresh,
}: AdminAccessControlSectionProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"ALL" | "ADMINS_ONLY" | "NON_ADMINS">("ALL");
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<Permission[]>([]);
  const [grantAdminRole, setGrantAdminRole] = useState(true);
  const [canCreateProject, setCanCreateProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const superAdmins = useMemo(
    () => members.filter((m) => normalizeRole(m.role) === "SUPER_ADMIN"),
    [members]
  );
  const delegatedAdmins = useMemo(
    () => members.filter((m) => normalizeRole(m.role) === "ADMIN"),
    [members]
  );

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const norm = normalizeRole(m.role);
      if (filterMode === "ADMINS_ONLY" && norm !== "SUPER_ADMIN" && norm !== "ADMIN") return false;
      if (filterMode === "NON_ADMINS" && (norm === "SUPER_ADMIN" || norm === "ADMIN")) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !m.name?.toLowerCase().includes(q) &&
          !m.email?.toLowerCase().includes(q) &&
          !m.department?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [members, search, filterMode]);

  const openConfigureModal = (member: any, forceGrant = false) => {
    const norm = normalizeRole(member.role);
    setEditingUser(member);
    setGrantAdminRole(forceGrant || norm === "ADMIN");
    const existingPerms = Array.isArray(member.adminPermissions) ? member.adminPermissions : [];
    setSelectedPerms(
      existingPerms.length > 0
        ? existingPerms
        : forceGrant || norm === "ADMIN"
          ? [...DEFAULT_ADMIN_PERMISSIONS]
          : []
    );
    setCanCreateProject(Boolean(member.canCreateProject));
  };

  const togglePermission = (key: Permission) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      const currentNorm = normalizeRole(editingUser.role);
      const nextRole =
        currentNorm === "SUPER_ADMIN"
          ? "SUPER_ADMIN"
          : grantAdminRole
            ? "ADMIN"
            : currentNorm === "ADMIN"
              ? "MEMBER"
              : currentNorm;

      const permsToSave = grantAdminRole ? selectedPerms : [];
      const projCreateFlag =
        canCreateProject || permsToSave.includes("project.create");

      const res = await fetch(`/api/admin/members/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: nextRole,
          adminPermissions: permsToSave,
          canCreateProject: projCreateFlag,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setToastMsg(
          grantAdminRole
            ? `Updated Admin access (${permsToSave.length} permission(s)) for ${editingUser.name}.`
            : `Revoked Admin access for ${editingUser.name}.`
        );
        setTimeout(() => setToastMsg(null), 4000);
        setEditingUser(null);
        onRefresh();
      } else {
        alert(json.error?.message || "Failed to update admin access");
      }
    } catch {
      alert("Network error updating admin permissions");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRevoke = async (member: any) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "MEMBER",
          adminPermissions: [],
        }),
      });
      const json = await res.json();
      if (json.success) {
        setToastMsg(`Revoked Admin access for ${member.name}. Role set to Member.`);
        setTimeout(() => setToastMsg(null), 4000);
        onRefresh();
      } else {
        alert(json.error?.message || "Failed to revoke admin access");
      }
    } catch {
      alert("Network error revoking admin access");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMsg}</span>
          </div>
          <button type="button" onClick={() => setToastMsg(null)} className="text-emerald-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Explainer Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-white border border-orange-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#FF6200]" />
            <h2 className="text-base font-black text-slate-900">
              Admin Access &amp; Delegated Permissions Control
            </h2>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            Only authorized Super Admins can grant or revoke Admin access. Assign specific permissions to each Admin member so they can only view and manage modules you authorize.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
          <div className="px-3.5 py-2 rounded-xl bg-white border border-purple-200">
            <div className="text-[10px] font-mono uppercase text-purple-600">Super Admins</div>
            <div className="text-lg font-black text-purple-700">{superAdmins.length}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white border border-orange-200">
            <div className="text-[10px] font-mono uppercase text-[#FF6200]">Delegated Admins</div>
            <div className="text-lg font-black text-[#FF6200]">{delegatedAdmins.length}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200">
            <div className="text-[10px] font-mono uppercase text-slate-500">Total Members</div>
            <div className="text-lg font-black text-slate-900">{members.length}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search member by name, email, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          {[
            { id: "ALL", label: "All Members" },
            { id: "ADMINS_ONLY", label: "Super Admins & Admins" },
            { id: "NON_ADMINS", label: "Standard Members & Leads" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilterMode(btn.id as any)}
              className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                filterMode === btn.id
                  ? "bg-orange-50 text-[#FF6200] border border-orange-200"
                  : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members Admin Access Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Assigned Admin Permissions</th>
                <th className="py-3 px-4 text-right">Super Admin Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((m) => {
                const normRole = normalizeRole(m.role);
                const isSuper = normRole === "SUPER_ADMIN";
                const isAdmin = normRole === "ADMIN";
                const perms: Permission[] = Array.isArray(m.adminPermissions) ? m.adminPermissions : [];

                return (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        {m.avatarUrl ? (
                          <img
                            src={m.avatarUrl}
                            alt={m.name}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-full bg-gradient-to-tr ${getAvatarGradient(
                              m.name
                            )} text-[11px] font-bold text-white flex items-center justify-center`}
                          >
                            {getInitials(m.name)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">
                            {m.name}
                            {m.id === currentUser?.id && (
                              <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-orange-100 text-[#FF6200]">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">{m.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-700">{m.department || "General"}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isSuper
                            ? "bg-purple-100 text-purple-700 border border-purple-200"
                            : isAdmin
                              ? "bg-orange-100 text-[#FF6200] border border-orange-200"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {normRole.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-md">
                      {isSuper ? (
                        <span className="text-[11px] font-semibold text-purple-700 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Full Organization Access (Unrestricted)</span>
                        </span>
                      ) : isAdmin ? (
                        perms.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {perms.map((pk) => {
                              const meta = ADMIN_CAPABILITIES.find((c) => c.key === pk);
                              return (
                                <span
                                  key={pk}
                                  className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[10px] font-semibold text-orange-800"
                                >
                                  {meta?.label || pk}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-600 italic">
                            Admin role assigned — click Configure to grant permissions
                          </span>
                        )
                      ) : (
                        <span className="text-[11px] text-slate-400">Standard role access only</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isSuper ? (
                        <span className="text-[10px] text-slate-400 font-mono">Permanent Authority</span>
                      ) : isAdmin ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openConfigureModal(m, false)}
                            className="px-3 py-1.5 rounded-lg bg-[#FF6200] hover:bg-[#e05600] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>Configure Permissions</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleQuickRevoke(m)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            Revoke Admin
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openConfigureModal(m, true)}
                          className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-[#FF6200] hover:text-white text-[#FF6200] border border-orange-200 text-[11px] font-bold flex items-center gap-1 ml-auto transition-colors cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Grant Admin Access</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Granular Admin Access Modal */}
      <ModalShell
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        titleId="configure-admin-perms-title"
        maxWidthClass="max-w-2xl"
        roundedClass="rounded-2xl"
      >
        {editingUser && (
          <>
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-orange-100 text-[#FF6200] border border-orange-200">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="configure-admin-perms-title" className="text-sm font-bold text-slate-900">
                    Manage Admin Access — {editingUser.name}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {editingUser.email} &bull; {editingUser.department || "General"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePermissions} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
                {/* Admin Role Toggle */}
                <label className="flex items-center justify-between p-4 rounded-2xl bg-orange-50/70 border border-orange-200 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-[#FF6200]" />
                      <span>Enable Delegated Admin Role (ADMIN)</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Grants access to the Admin Control Center strictly scoped to the permissions checked below.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={grantAdminRole}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setGrantAdminRole(next);
                      if (next && selectedPerms.length === 0) {
                        setSelectedPerms([...DEFAULT_ADMIN_PERMISSIONS]);
                      }
                    }}
                    className="w-4 h-4 accent-[#FF6200]"
                  />
                </label>

                {grantAdminRole && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-700 uppercase text-[11px]">
                        Select Specific Admin Permissions ({selectedPerms.length}/{ADMIN_CAPABILITIES.length})
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSelectedPerms(ADMIN_CAPABILITIES.map((c) => c.key))}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPerms([
                              "admin.overview.view",
                              "admin.projects.manage",
                              "admin.tasks.manage",
                              "admin.bugs.view",
                            ])
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold cursor-pointer"
                        >
                          Ops Preset
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPerms([])}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold cursor-pointer"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ADMIN_CAPABILITIES.map((cap) => {
                        const checked = selectedPerms.includes(cap.key);
                        return (
                          <label
                            key={cap.key}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                              checked
                                ? "bg-orange-50/60 border-orange-300"
                                : "bg-slate-50 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(cap.key)}
                              className="mt-0.5 accent-[#FF6200]"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900">{cap.label}</div>
                              <div className="text-[10px] text-slate-500 leading-relaxed mt-0.5">
                                {cap.description}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <span className="font-semibold text-slate-700">Allow Creating New Organization Projects</span>
                  <input
                    type="checkbox"
                    checked={canCreateProject || selectedPerms.includes("project.create")}
                    onChange={(e) => setCanCreateProject(e.target.checked)}
                    className="accent-[#FF6200]"
                  />
                </label>
              </div>

              <div className="shrink-0 flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#FF6200] hover:bg-[#e05600] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : grantAdminRole ? "Save Admin Access" : "Revoke Admin Access"}
                </button>
              </div>
            </form>
          </>
        )}
      </ModalShell>
    </div>
  );
}
