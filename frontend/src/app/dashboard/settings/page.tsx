"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { RiSave3Line, RiEyeLine, RiEyeOffLine, RiShieldLine, RiLoader4Line, RiAlertLine } from "react-icons/ri";
import { TopBar } from "@/components/layout/TopBar";
import { useAuthStore } from "@/store/authStore";
import { api, extractErrorMessage } from "@/lib/api";
import toast from "react-hot-toast";

const TABS = ["Profile", "API Keys", "Models", "Notifications"] as const;
type Tab = typeof TABS[number];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Profile");
  const { user, setUser } = useAuthStore();

  const [fullName, setFullName]       = useState(user?.full_name ?? "");
  const [openRouterKey, setOpenRouterKey] = useState("");
  const [tavilyKey, setTavilyKey]     = useState("");
  const [showKeys, setShowKeys]       = useState(false);
  const [currentPw, setCurrentPw]     = useState("");
  const [newPw, setNewPw]             = useState("");
  const [confirmPw, setConfirmPw]     = useState("");

  const profileMutation = useMutation({
    mutationFn: (data: any) => api.patch("/auth/me", data).then((r) => r.data),
    onSuccess: (updated) => { setUser(updated); toast.success("Profile updated."); },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const passwordMutation = useMutation({
    mutationFn: (data: any) => api.post("/auth/change-password", data).then((r) => r.data),
    onSuccess: () => { toast.success("Password changed."); setCurrentPw(""); setNewPw(""); setConfirmPw(""); },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const handlePasswordChange = () => {
    if (newPw !== confirmPw) { toast.error("Passwords do not match."); return; }
    if (newPw.length < 8)    { toast.error("Password must be at least 8 characters."); return; }
    passwordMutation.mutate({ current_password: currentPw, new_password: newPw });
  };

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="glass-card p-4 sm:p-5 space-y-4">
      <h3 className="text-sm font-semibold text-white border-b border-white/10 pb-3">{title}</h3>
      {children}
    </div>
  );

  const Field = ({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) => (
    <div>
      <label htmlFor={htmlFor} className="text-xs font-medium text-gray-300 block mb-1.5">{label}</label>
      {children}
    </div>
  );

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-3xl mx-auto">
      <TopBar title="Settings" subtitle="Configure your account and integrations" />

      {/* Tabs — scroll on mobile */}
      <div className="flex gap-1 p-1 bg-white/5 rounded-lg overflow-x-auto no-scrollbar w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 sm:px-4 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === tab ? "bg-brand-600 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <motion.div key={activeTab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {activeTab === "Profile" && (
          <>
            <Section title="Personal Information">
              <Field label="Full Name" htmlFor="settings-fullname">
                <input
                  id="settings-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                  placeholder="Your full name"
                />
              </Field>
              <Field label="Email Address" htmlFor="settings-email">
                <input id="settings-email" type="email" value={user?.email ?? ""} disabled className="input-field opacity-50 cursor-not-allowed" />
              </Field>
              <Field label="Role" htmlFor="settings-role">
                <input id="settings-role" type="text" value={user?.role ?? ""} disabled className="input-field opacity-50 cursor-not-allowed capitalize" />
              </Field>
              <button onClick={() => profileMutation.mutate({ full_name: fullName })} disabled={profileMutation.isPending} className="btn-primary text-xs">
                {profileMutation.isPending ? <RiLoader4Line size={12} className="animate-spin" /> : <RiSave3Line size={12} />}
                Save Profile
              </button>
            </Section>

            <Section title="Change Password">
              <Field label="Current Password" htmlFor="settings-current-pw">
                <input id="settings-current-pw" type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className="input-field" placeholder="••••••••" />
              </Field>
              <Field label="New Password" htmlFor="settings-new-pw">
                <input id="settings-new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="input-field" placeholder="••••••••" />
              </Field>
              <Field label="Confirm New Password" htmlFor="settings-confirm-pw">
                <input id="settings-confirm-pw" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className="input-field" placeholder="••••••••" />
              </Field>
              <button onClick={handlePasswordChange} disabled={passwordMutation.isPending || !currentPw || !newPw} className="btn-primary text-xs">
                {passwordMutation.isPending ? <RiLoader4Line size={12} className="animate-spin" /> : <RiShieldLine size={12} />}
                Update Password
              </button>
            </Section>
          </>
        )}

        {activeTab === "API Keys" && (
          <Section title="External API Keys">
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3 text-xs text-yellow-300">
              <div className="flex items-start gap-2">
                <RiAlertLine size={14} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                <span>Set these in <code className="text-yellow-200">backend/.env</code> and restart the server. These fields are for reference only.</span>
              </div>
            </div>
            <Field label="OpenRouter API Key" htmlFor="settings-openrouter-key">
              <div className="relative">
                <input
                  id="settings-openrouter-key"
                  type={showKeys ? "text" : "password"}
                  value={openRouterKey}
                  onChange={(e) => setOpenRouterKey(e.target.value)}
                  className="input-field pr-10"
                  placeholder="sk-or-v1-…"
                />
                <button onClick={() => setShowKeys(!showKeys)} className="absolute right-3 top-2.5 text-gray-400 hover:text-white">
                  {showKeys ? <RiEyeOffLine size={15} /> : <RiEyeLine size={15} />}
                </button>
              </div>
            </Field>
            <Field label="Tavily API Key (Web Search)" htmlFor="settings-tavily-key">
              <input
                id="settings-tavily-key"
                type={showKeys ? "text" : "password"}
                value={tavilyKey}
                onChange={(e) => setTavilyKey(e.target.value)}
                className="input-field"
                placeholder="tvly-…"
              />
            </Field>
            <p className="text-xs text-gray-500">
              Get OpenRouter key at{" "}
              <a href="https://openrouter.ai" className="text-brand-400 hover:underline" target="_blank" rel="noreferrer">openrouter.ai</a>
              {" · "}
              Get Tavily key at{" "}
              <a href="https://tavily.com" className="text-brand-400 hover:underline" target="_blank" rel="noreferrer">tavily.com</a>
            </p>
          </Section>
        )}

        {activeTab === "Models" && (
          <Section title="Model Configuration">
            <p className="text-xs text-gray-400 mb-3">
              Default models are set in <code className="text-brand-300">backend/.env</code>. Each agent can be overridden from the Agents page.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: "Default Model",  value: "openai/gpt-4o-mini" },
                { label: "Fast Model",     value: "openai/gpt-4o-mini" },
                { label: "Embedding Model",value: "text-embedding-3-small" },
                { label: "LangGraph",      value: "v0.1.19" },
              ].map(({ label, value }) => (
                <div key={label} className="bg-white/5 rounded-lg p-3">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-xs font-medium text-white mt-0.5 font-mono">{value}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {activeTab === "Notifications" && (
          <Section title="Notification Preferences">
            {[
              { label: "Task Completed",        desc: "Notify when an agent task finishes"     },
              { label: "Task Failed",           desc: "Alert on task execution errors"         },
              { label: "Approval Required",     desc: "Notify when a task needs your approval" },
              { label: "System Alerts",         desc: "Critical system and security events"    },
            ].map(({ label, desc }) => (
              <div key={label} className="flex items-center justify-between gap-4 py-2 border-b border-white/5 last:border-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
                <div className="w-10 h-5 rounded-full bg-brand-600 relative flex-shrink-0 cursor-pointer">
                  <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow" />
                </div>
              </div>
            ))}
          </Section>
        )}
      </motion.div>
    </div>
  );
}
