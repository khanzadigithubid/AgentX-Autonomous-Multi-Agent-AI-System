"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RiLoader4Line, RiFlashlightLine, RiEyeLine, RiEyeOffLine,
  RiCheckboxCircleLine, RiCloseCircleLine, RiUserLine, RiMailLine, RiLockLine,
} from "react-icons/ri";
import { useMutation } from "@tanstack/react-query";
import { authApi, extractErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

function sanitizeUsername(raw: string) {
  return raw.trim().replace(/[\s.\-]+/g, "_").replace(/[^a-zA-Z0-9_]/g, "").replace(/_+/g, "_").replace(/^_|_$/g, "");
}

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`flex items-center gap-1.5 text-xs font-[500] ${ok ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--text-tertiary)]"}`}>
      {ok
        ? <RiCheckboxCircleLine size={13} className="flex-shrink-0" />
        : <RiCloseCircleLine size={13} className="flex-shrink-0" />
      }
      {label}
    </span>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);

  const cleanUsername = useMemo(() => sanitizeUsername(username), [username]);
  const pwHasUpper    = /[A-Z]/.test(password);
  const pwHasDigit    = /[0-9]/.test(password);
  const pwLong        = password.length >= 8;
  const canSubmit     = pwLong && pwHasUpper && pwHasDigit && username.trim().length >= 3 && email.trim().length > 0;

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.register,
    onSuccess: async (user) => {
      const tokens = await authApi.login({ email, password });
      setAuth(user, tokens.access_token, tokens.refresh_token);
      toast.success(`Welcome to AgentX, ${user.username}!`);
      router.push("/dashboard");
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="min-h-screen flex bg-[var(--surface-base)]">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-2/5 relative overflow-hidden
        bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 items-center justify-center p-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full bg-brand-300/20 blur-3xl" />
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }} />
        </div>
        <div className="relative z-10 text-white text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mx-auto mb-6 shadow-2xl border border-white/20">
            <RiFlashlightLine size={32} className="text-white" />
          </div>
          <h2 className="text-3xl font-[900] mb-3 tracking-tight">Join AgentX</h2>
          <p className="text-white/70 text-base font-[300]">Your AI agents are ready to work</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.4,0,0.2,1] }}
          className="w-full max-w-sm py-6"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg">
              <RiFlashlightLine size={20} className="text-white" />
            </div>
            <span className="font-[800] text-xl gradient-text">AgentX</span>
          </div>

          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-[800] text-[var(--text-primary)] tracking-tight">
              Create account
            </h2>
            <p className="text-[var(--text-secondary)] mt-2 text-sm">
              Get started for free, no credit card required
            </p>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); if (canSubmit) mutate({ full_name: fullName || undefined, username, email, password }); }}
            className="space-y-4"
            noValidate
          >
            {/* Full Name */}
            <div>
              <label htmlFor="reg-fullname" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Full Name <span className="text-[var(--text-tertiary)] normal-case font-[400]">(optional)</span>
              </label>
              <div className="relative">
                <RiUserLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input id="reg-fullname" name="full_name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name" className="input-field pl-10" autoComplete="name" />
              </div>
            </div>

            {/* Username */}
            <div>
              <label htmlFor="reg-username" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Username <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <RiUserLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input id="reg-username" name="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. bisma_ai" required className="input-field pl-10" autoComplete="username" />
              </div>
              {username.length > 0 && (
                <p className="text-xs mt-1.5 text-[var(--text-tertiary)]">
                  Saved as: <span className="font-mono font-[600] text-brand-600 dark:text-brand-400">{cleanUsername || "…"}</span>
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <RiMailLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input id="reg-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com" required className="input-field pl-10" autoComplete="email" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <RiLockLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  id="reg-password" name="password"
                  type={showPw ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  required className="input-field pl-10 pr-11" autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors">
                  {showPw ? <RiEyeOffLine size={16} /> : <RiEyeLine size={16} />}
                </button>
              </div>
              <div className="flex gap-4 mt-2 flex-wrap">
                <Rule ok={pwLong}     label="8+ characters"   />
                <Rule ok={pwHasUpper} label="Uppercase letter" />
                <Rule ok={pwHasDigit} label="Number"           />
              </div>
            </div>

            <button type="submit" disabled={isPending || !canSubmit} className="btn-primary w-full py-3 mt-2">
              {isPending
                ? <><RiLoader4Line size={16} className="animate-spin" /> Creating account…</>
                : "Create account"
              }
            </button>
          </form>

          <p className="text-sm text-center text-[var(--text-secondary)] mt-6">
            Already have an account?{" "}
            <Link href="/login" className="font-[600] text-brand-600 dark:text-brand-400 hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
