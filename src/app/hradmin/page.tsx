"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { HRAdminView } from "@/components/views/HRAdminView";
import { isHRAdmin } from "@/lib/permissions";

export default function HRAdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && isHRAdmin(json.data?.user?.role)) {
          setCurrentUser(json.data.user);
        } else if (json.success) {
          router.replace("/dashboard?error=FORBIDDEN");
        } else {
          router.replace("/hrmssuperadmin/login");
        }
      })
      .catch(() => router.replace("/hrmssuperadmin/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading || !currentUser) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50 text-slate-800 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-semibold text-slate-700">Verifying HR Admin Authorization...</span>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      currentTab="hradmin"
      onSelectTab={(tab) => {
        if (tab !== "hradmin") router.push(`/dashboard?tab=${tab}`);
      }}
      currentUser={currentUser}
      unreadCount={0}
      onOpenCreateTask={() => router.push("/dashboard?create=true")}
      onOpenSearch={() => {}}
      onOpenNotifications={() => {}}
      onOpenDevMailbox={() => {}}
      onToggleAI={() => {}}
      onLogout={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.replace("/hrmssuperadmin/login");
      }}
    >
      <HRAdminView currentUser={currentUser} />
    </AppShell>
  );
}
