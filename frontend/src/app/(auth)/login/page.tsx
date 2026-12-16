"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RiLoader4Line, RiFlashlightLine, RiEyeLine, RiEyeOffLine,
  RiMailLine, RiLockLine, RiShieldCheckLine, RiCheckboxCircleLine,
} from "react-icons/ri";
import { useMutation } from "@tanstack/react-query";
import { authApi, extractErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "https://agentx-autonomous-multi-agent-ai-system.onrender.com/api/v1";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const [waking, setWaking]     = useState(true);

  // Ping backend on mount to wake it up
  useEffect(() => {
    const wake = async () => {
      try {
        const res = await fetch(API_BASE.replace("/api/v1", "") + "/health");
        if (res.ok) { setServerReady(true); setWaking(false); }
        else { setWaking(false); }
      } catch {
        setWaking(false);
      }
    };
    wake();
    const t = setTimeout(() => { setWaking(false); }, 15000);
    return () => clearTimeout(t);
  }, []);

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
    onError: (err) => {
      const msg = extractErrorMessage(err);
      if (msg.includes("Incorrect") || msg.includes("401")) {
        toast.error("Wrong email or password. Please check and try again.");
      } else if (msg.includes("timeout") || msg.includes("network") || msg.toLowerCase().includes("network")) {
        toast.error("Server is starting up. Please wait 30 seconds and try again.");
      } else {
        toast.error(msg);
      }
    },
  });

  return (
    <div className="min-h-screen flex bg-[var(--surface-base)]">

      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden
        bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 items-center justify-center p-12">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full bg-brand-300/20 blur-3xl" />
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }} />
        </div>
        <div className="relative z-10 max-w-md text-white">
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-8 shadow-2xl border border-white/20">
            <RiFlashlightLine size={32} className="text-white" />
          </div>
          <h1 className="text-4xl font-[900] mb-4 leading-tight tracking-tight">AgentX</h1>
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
          <div className="mt-10 pt-8 border-t border-white/15 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${serverReady ? "bg-emerald-400" : waking ? "bg-yellow-400 animate-pulse" : "bg-gray-400"}`} />
            <p className="text-xs text-white/50 font-[400]">
              {serverReady ? "Server online" : waking ? "Server starting up…" : "Server ready"}
            </p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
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

          {/* Server status banner */}
          {waking && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2.5">
              <RiLoader4Line size={15} className="text-amber-600 dark:text-amber-400 animate-spin flex-shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-300 font-[500]">
                Server is starting up — may take 30-60 seconds
              </p>
            </div>
          )}
          {serverReady && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-2.5">
              <RiCheckboxCircleLine size={15} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <p className="text-xs text-emerald-700 dark:text-emerald-300 font-[500]">
                Server is online — you can sign in
              </p>
            </div>
          )}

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
                  id="login-email" name="email"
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
                  id="login-password" name="password"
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
              disabled={isPending}
              className="btn-primary w-full py-3 text-sm sm:text-base mt-2"
            >
              {isPending
                ? <><RiLoader4Line size={16} className="animate-spin" /> Signing in…</>
                : "Sign in"
              }
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-default)]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-[var(--surface-base)] text-[var(--text-tertiary)]">
                New to AgentX?
              </span>
            </div>
          </div>

          <Link href="/register">
            <button className="btn-secondary w-full py-2.5 font-[600]">
              Create a free account →
            </button>
          </Link>

          <p className="text-xs text-[var(--text-tertiary)] text-center mt-6 font-[400]">
            Powered by LangGraph · OpenRouter · FastAPI · Next.js
          </p>
        </motion.div>
      </div>
    </div>
  );
}
