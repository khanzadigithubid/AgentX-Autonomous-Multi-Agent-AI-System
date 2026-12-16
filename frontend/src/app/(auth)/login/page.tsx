"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RiLoader4Line, RiFlashlightLine, RiEyeLine, RiEyeOffLine,
  RiMailLine, RiLockLine, RiShieldCheckLine,
} from "react-icons/ri";
import { useMutation } from "@tanstack/react-query";
import { authApi, extractErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (tokens) => {
      localStorage.setItem("access_token", tokens.access_token);
      localStorage.setItem("refresh_token", tokens.refresh_token);
      const user = await authApi.me();
      setAuth(user, tokens.access_token, tokens.refresh_token);
      toast.success(`Welcome back, ${user.username}!`);
      router.push("/dashboard");
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="min-h-screen flex bg-[var(--surface-base)]">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden
        bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 items-center justify-center p-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full bg-brand-300/20 blur-3xl" />
          {/* Grid pattern */}
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }} />
        </div>
        <div className="relative z-10 max-w-md text-white">
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-8 shadow-2xl border border-white/20">
            <RiFlashlightLine size={32} className="text-white" />
          </div>
          <h1 className="text-4xl font-[900] mb-4 leading-tight tracking-tight">
            AgentX
          </h1>
          <p className="text-xl font-[300] text-white/80 mb-8 leading-relaxed">
            Autonomous Multi-Agent AI System
          </p>
          <div className="space-y-4">
            {[
              "7 specialized AI agents working together",
              "Real-time task execution with LangGraph",
              "RAG-powered document intelligence",
              "Web research with Tavily integration",
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-3 text-white/70">
                <RiShieldCheckLine size={16} className="text-white/90 flex-shrink-0" />
                <span className="text-sm font-[400]">{feat}</span>
              </div>
            ))}
          </div>
          <div className="mt-10 pt-8 border-t border-white/15">
            <p className="text-xs text-white/40 font-[400]">
              Powered by LangGraph · OpenRouter · FastAPI · Next.js
            </p>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.4,0,0.2,1] }}
          className="w-full max-w-sm"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg">
              <RiFlashlightLine size={20} className="text-white" />
            </div>
            <span className="font-[800] text-xl gradient-text">AgentX</span>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-[800] text-[var(--text-primary)] tracking-tight">
              Welcome back
            </h2>
            <p className="text-[var(--text-secondary)] mt-2 text-sm sm:text-base">
              Sign in to your account to continue
            </p>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); mutate({ email, password }); }}
            className="space-y-4"
            noValidate
          >
            {/* Email */}
            <div>
              <label htmlFor="login-email" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Email address
              </label>
              <div className="relative">
                <RiMailLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  id="login-email"
                  name="email"
                  type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required autoComplete="email"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="login-password" className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <RiLockLine size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  id="login-password"
                  name="password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required autoComplete="current-password"
                  className="input-field pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {showPw ? <RiEyeOffLine size={16} /> : <RiEyeLine size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending || !email || !password}
              className="btn-primary w-full py-3 text-sm sm:text-base mt-2"
            >
              {isPending
                ? <><RiLoader4Line size={16} className="animate-spin" /> Connecting…</>
                : "Sign in"
              }
            </button>
            {isPending && (
              <div className="mt-3 p-3 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-500/30">
                <p className="text-xs text-center text-brand-700 dark:text-brand-300 font-[500]">
                  ⚡ Server is starting up — this may take 30-60 seconds on first use
                </p>
                <div className="mt-2 h-1 bg-brand-100 dark:bg-brand-900/40 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full animate-pulse" style={{ width: "60%" }} />
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              Don't have an account?{" "}
              <Link href="/register" className="font-[600] text-brand-600 dark:text-brand-400 hover:underline">
                Create one free
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
