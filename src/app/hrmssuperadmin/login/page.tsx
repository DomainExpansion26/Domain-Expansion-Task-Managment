"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Building2, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2, UserPlus, Eye, EyeOff } from "lucide-react";

function HRMSSuperAdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "true";
  const emailParam = searchParams.get("email");

  const [email, setEmail] = useState(emailParam || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && (json.data?.user?.role === "HR_ADMIN" || json.data?.user?.role === "SUPER_ADMIN")) {
          router.replace("/hrmssuperadmin");
        } else {
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        setCheckingAuth(false);
      });
  }, [router]);

  useEffect(() => {
    if (emailParam) setEmail(emailParam);
  }, [emailParam]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!email.trim() || !password) {
      setError("Please enter your HRMS Super Admin email and password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          portal: "HRMS_SUPER_ADMIN",
        }),
      });

      const json = await res.json();
      if (json.success) {
        // Successful HRMS Super Admin login -> go to HRMS Admin Dashboard
        router.replace("/hrmssuperadmin");
      } else {
        setError(json.error?.message || "Invalid credentials or unauthorized.");
      }
    } catch (err) {
      setError("Network error logging into HRMS Super Admin portal.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="p-12 rounded-3xl bg-white border border-slate-200 flex items-center justify-center gap-3 text-xs text-slate-500">
        <div className="w-5 h-5 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
        <span>Checking HRMS Admin session...</span>
      </div>
    );
  }

  return (
    <div className="p-8 rounded-3xl bg-white border border-pink-500/30 shadow-[0_0_40px_rgba(236,72,153,0.15)] space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-pink-500/15 border border-pink-500/30 text-pink-400">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">HRMS Super Admin Sign In</h2>
            <p className="text-[11px] text-slate-500">Human resources control center</p>
          </div>
        </div>
      </div>

      {registered && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>HRMS Super Admin account created! Please sign in below.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4 text-xs">
        <div>
          <label className="block text-slate-700 font-semibold mb-1.5">HRMS Admin Email</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              placeholder="hrms.admin@domainexpansion.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-pink-500"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-slate-700 font-semibold">Password</label>
            <Link
              href="/forgot-password?portal=HRMSSUPERADMIN"
              className="text-[11px] text-pink-600 hover:underline font-semibold"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-pink-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 transition-colors focus:outline-none cursor-pointer"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:opacity-95 text-white font-bold tracking-wide transition-all shadow-[0_0_25px_rgba(236,72,153,0.3)] flex items-center justify-center gap-2"
        >
          <span>{loading ? "Authenticating..." : "Sign In to HRMS Admin"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
        <span className="text-slate-500">Initial HRMS setup?</span>
        <Link
          href="/hrmssuperadmin/create-account"
          className="flex items-center gap-1 text-pink-600 font-bold hover:underline"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Create HRMS Admin</span>
        </Link>
      </div>
    </div>
  );
}

export default function HRMSSuperAdminLoginPage() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-slate-50 relative overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute -top-40 left-1/4 w-[500px] h-[500px] bg-pink-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-40 right-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-600 text-white shadow-[0_0_25px_rgba(236,72,153,0.4)] mb-2">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            HRMS <span className="text-pink-600">SUPER ADMIN</span>
          </h1>
          <p className="text-xs text-slate-500 font-mono tracking-widest uppercase">
            Domain Expansion &bull; Administrative Control Center
          </p>
        </div>

        <Suspense
          fallback={
            <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              Loading HRMS Super Admin portal...
            </div>
          }
        >
          <HRMSSuperAdminLoginForm />
        </Suspense>

        <div className="text-center text-xs text-slate-500">
          <Link href="/hrms/login" className="hover:text-slate-900 underline">
            &larr; Switch to HRMS Employee Login
          </Link>
        </div>
      </div>
    </div>
  );
}
