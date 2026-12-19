"use client";

import {
  RiNotification3Line, RiMoonLine, RiSunLine, RiSearchLine,
  RiCloseLine, RiCheckboxCircleLine, RiTimeLine, RiLoader4Line,
  RiUserLine, RiSettings3Line, RiLogoutBoxLine,
} from "react-icons/ri";
import { useTheme } from "next-themes";
import { useAuthStore } from "@/store/authStore";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface TopBarProps {
  title: string;
  subtitle?: string;
}

// Fake notifications
const NOTIFICATIONS = [
  { id: 1, title: "Task Completed",    desc: "Research on LLMs finished successfully",  time: "2m ago",  icon: RiCheckboxCircleLine, color: "text-emerald-500", read: false },
  { id: 2, title: "Agent Running",     desc: "Coding Agent is processing your task",     time: "5m ago",  icon: RiLoader4Line,        color: "text-brand-500",   read: false },
  { id: 3, title: "Task Pending",      desc: "New task waiting for execution",           time: "10m ago", icon: RiTimeLine,           color: "text-amber-500",   read: true  },
];

export function TopBar({ title, subtitle }: TopBarProps) {
  const { theme, setTheme }   = useTheme();
  const { user, logout }      = useAuthStore();
  const router                = useRouter();
  const [search, setSearch]   = useState("");
  const [showSearch, setShowSearch]   = useState(false);
  const [showNotifs, setShowNotifs]   = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifs, setNotifs]           = useState(NOTIFICATIONS);

  const notifsRef  = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef  = useRef<HTMLDivElement>(null);

  const unread = notifs.filter(n => !n.read).length;

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifsRef.current  && !notifsRef.current.contains(e.target as Node))  setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);
      if (searchRef.current  && !searchRef.current.contains(e.target as Node))  setShowSearch(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = () => setNotifs(n => n.map(x => ({ ...x, read: true })));

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && search.trim()) {
      router.push(`/dashboard/tasks?search=${encodeURIComponent(search.trim())}`);
      setSearch("");
      setShowSearch(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16
      bg-[var(--surface-overlay)] border-b border-[var(--border-default)]
      backdrop-blur-xl backdrop-saturate-150">

      {/* Title */}
      <div className="flex-1 min-w-0">
        <h1 className="text-sm sm:text-base font-[700] text-[var(--text-primary)] truncate leading-tight tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-[var(--text-tertiary)] hidden sm:block mt-0.5">{subtitle}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0">

        {/* Search — desktop inline */}
        <div ref={searchRef} className="relative hidden lg:block">
          <div className="flex items-center gap-2 h-9 px-3 rounded-xl
            bg-[var(--surface-raised)] border border-[var(--border-default)]
            hover:border-brand-500/40 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15
            transition-all shadow-sm cursor-text"
            onClick={() => document.getElementById("topbar-search")?.focus()}
          >
            <RiSearchLine size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
            <input
              id="topbar-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearch}
              placeholder="Quick search..."
              className="bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-tertiary)] outline-none w-36"
            />
            <kbd className="text-[10px] text-[var(--text-tertiary)] bg-[var(--border-default)] px-1.5 py-0.5 rounded font-mono flex-shrink-0">Ctrl+K</kbd>
          </div>
        </div>

        {/* Search icon — mobile */}
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center
            bg-[var(--surface-raised)] border border-[var(--border-default)]
            text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400
            hover:border-brand-300 dark:hover:border-brand-500/40 transition-all shadow-sm"
        >
          <RiSearchLine size={16} />
        </button>

        {/* Mobile search bar */}
        {showSearch && (
          <div ref={searchRef} className="lg:hidden absolute top-14 left-0 right-0 px-4 pb-3 pt-2
            bg-[var(--surface-overlay)] border-b border-[var(--border-default)] backdrop-blur-xl z-30">
            <div className="relative">
              <RiSearchLine size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearch}
                placeholder="Search tasks, agents…"
                className="input-field pl-9 pr-9"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
                  <RiCloseLine size={16} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="w-9 h-9 rounded-xl flex items-center justify-center
            bg-[var(--surface-raised)] border border-[var(--border-default)]
            text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400
            hover:border-brand-300 dark:hover:border-brand-500/40
            hover:bg-brand-50 dark:hover:bg-brand-900/20
            transition-all shadow-sm"
        >
          {theme === "dark" ? <RiSunLine size={16} /> : <RiMoonLine size={16} />}
        </button>

        {/* Notifications */}
        <div ref={notifsRef} className="relative">
          <button
            onClick={() => { setShowNotifs(!showNotifs); setShowProfile(false); }}
            className="relative w-9 h-9 rounded-xl flex items-center justify-center
              bg-[var(--surface-raised)] border border-[var(--border-default)]
              text-[var(--text-secondary)] hover:text-[var(--text-primary)]
              hover:border-[var(--border-strong)] transition-all shadow-sm"
          >
            <RiNotification3Line size={16} />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-500 rounded-full
                border-2 border-[var(--surface-overlay)] text-[9px] font-[700] text-white
                flex items-center justify-center shadow-sm">
                {unread}
              </span>
            )}
          </button>

          {/* Notifications dropdown */}
          {showNotifs && (
            <div className="absolute right-0 top-11 w-80 bg-[var(--surface-raised)] border border-[var(--border-default)]
              rounded-2xl shadow-2xl shadow-black/20 z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-default)]">
                <p className="text-sm font-[700] text-[var(--text-primary)]">Notifications</p>
                {unread > 0 && (
                  <button onClick={markAllRead} className="text-xs font-[600] text-brand-600 dark:text-brand-400 hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifs.map((n) => {
                  const Ic = n.icon;
                  return (
                    <div
                      key={n.id}
                      onClick={() => setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
                      className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors
                        hover:bg-[var(--border-default)] border-b border-[var(--border-default)] last:border-0
                        ${!n.read ? "bg-brand-50/50 dark:bg-brand-900/10" : ""}`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
                        bg-[var(--surface-base)] border border-[var(--border-default)]`}>
                        <Ic size={15} className={n.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-[600] text-[var(--text-primary)] truncate">{n.title}</p>
                          {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-[400]">{n.desc}</p>
                        <p className="text-[10px] text-[var(--text-tertiary)] mt-1 font-[500]">{n.time}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-3 border-t border-[var(--border-default)]">
                <Link href="/dashboard/logs" onClick={() => setShowNotifs(false)}>
                  <button className="w-full text-xs font-[600] text-brand-600 dark:text-brand-400 hover:underline py-1">
                    View all activity →
                  </button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Avatar / Profile */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => { setShowProfile(!showProfile); setShowNotifs(false); }}
            className="flex items-center gap-2 pl-1 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700
              flex items-center justify-center text-white text-sm font-[700]
              shadow-md shadow-brand-900/30 ring-2 ring-brand-500/20
              group-hover:ring-brand-500/50 transition-all cursor-pointer">
              {user?.username?.[0]?.toUpperCase() ?? "U"}
            </div>
          </button>

          {/* Profile dropdown */}
          {showProfile && (
            <div className="absolute right-0 top-11 w-56 bg-[var(--surface-raised)] border border-[var(--border-default)]
              rounded-2xl shadow-2xl shadow-black/20 z-50 overflow-hidden">
              {/* User info */}
              <div className="px-4 py-3 border-b border-[var(--border-default)] bg-gradient-to-r from-brand-600/5 to-transparent">
                <p className="text-sm font-[700] text-[var(--text-primary)] truncate">{user?.full_name ?? user?.username}</p>
                <p className="text-xs text-[var(--text-tertiary)] truncate mt-0.5 font-[400]">{user?.email}</p>
                <span className="inline-block mt-1.5 text-[10px] font-[600] text-brand-600 dark:text-brand-400
                  bg-brand-50 dark:bg-brand-900/30 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-500/30 capitalize">
                  {user?.role}
                </span>
              </div>

              {/* Menu items */}
              <div className="p-1.5">
                <Link href="/dashboard/settings" onClick={() => setShowProfile(false)}>
                  <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm
                    text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)] transition-all text-left">
                    <RiUserLine size={15} className="flex-shrink-0" />
                    <span className="font-[500]">Profile</span>
                  </button>
                </Link>
                <Link href="/dashboard/settings" onClick={() => setShowProfile(false)}>
                  <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm
                    text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)] transition-all text-left">
                    <RiSettings3Line size={15} className="flex-shrink-0" />
                    <span className="font-[500]">Settings</span>
                  </button>
                </Link>
              </div>

              <div className="p-1.5 border-t border-[var(--border-default)]">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm
                    text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/15 transition-all text-left"
                >
                  <RiLogoutBoxLine size={15} className="flex-shrink-0" />
                  <span className="font-[600]">Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
