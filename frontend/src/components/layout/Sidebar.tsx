"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  RiDashboardLine, RiRobot2Line, RiListCheck2, RiGitBranchLine,
  RiSearchLine, RiFileTextLine, RiBrainLine, RiFileList2Line,
  RiBarChartBoxLine, RiSettings3Line, RiFlashlightLine,
  RiLogoutBoxLine, RiArrowLeftSLine, RiArrowRightSLine, RiCloseLine,
  RiEyeLine,
} from "react-icons/ri";
import { clsx } from "clsx";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard",                icon: RiDashboardLine,   label: "Overview",      section: "main"     },
  { href: "/dashboard/agents",         icon: RiRobot2Line,      label: "Agents",        section: "main"     },
  { href: "/dashboard/tasks",          icon: RiListCheck2,      label: "Tasks",         section: "main"     },
  { href: "/dashboard/research",       icon: RiSearchLine,      label: "Research",      section: "main"     },
  { href: "/dashboard/documents",      icon: RiFileTextLine,    label: "Documents",     section: "main"     },
  { href: "/dashboard/observability",  icon: RiEyeLine,         label: "Observability", section: "tools"    },
  { href: "/dashboard/workflows",      icon: RiGitBranchLine,   label: "Workflows",     section: "tools"    },
  { href: "/dashboard/memory",         icon: RiBrainLine,       label: "Memory",        section: "tools"    },
  { href: "/dashboard/logs",           icon: RiFileList2Line,   label: "Logs",          section: "tools"    },
  { href: "/dashboard/analytics",      icon: RiBarChartBoxLine, label: "Analytics",     section: "tools"    },
  { href: "/dashboard/settings",       icon: RiSettings3Line,   label: "Settings",      section: "settings" },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

function SidebarContent({
  collapsed, isMobile, onMobileClose, pathname, user, handleLogout,
}: {
  collapsed: boolean;
  isMobile: boolean;
  onMobileClose?: () => void;
  pathname: string;
  user: any;
  handleLogout: () => void;
}) {
  const show = !collapsed || isMobile;

  const mainItems    = NAV_ITEMS.filter(i => i.section === "main");
  const toolItems    = NAV_ITEMS.filter(i => i.section === "tools");
  const settingItems = NAV_ITEMS.filter(i => i.section === "settings");

  const NavItem = ({ href, icon: Icon, label }: typeof NAV_ITEMS[0]) => {
    const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
    return (
      <Link href={href} onClick={onMobileClose}>
        <div className={clsx(
          "relative flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer group",
          active
            ? "bg-gradient-to-r from-brand-600/20 to-brand-500/10 text-brand-500 dark:text-brand-400"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[rgba(109,40,217,0.06)]"
        )}>
          {active && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-brand-500 rounded-r-full" />
          )}
          <Icon size={18} className="flex-shrink-0" />
          {show && (
            <span className="whitespace-nowrap font-[500]">{label}</span>
          )}
          {active && show && (
            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-500 shadow-sm shadow-brand-500/50 flex-shrink-0" />
          )}
        </div>
      </Link>
    );
  };

  const SectionLabel = ({ label }: { label: string }) => show ? (
    <p className="px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em] text-[var(--text-tertiary)] mt-2 mb-1">
      {label}
    </p>
  ) : <div className="my-2 mx-2 h-px bg-[var(--border-default)]" />;

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-3 h-16 border-b border-[var(--border-default)] flex-shrink-0">
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-900/40">
          <RiFlashlightLine className="w-5 h-5 text-white" />
        </div>
        {show && (
          <motion.div
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col min-w-0"
          >
            <span className="font-[800] text-base gradient-text leading-tight tracking-tight">AgentX</span>
            <span className="text-[10px] text-[var(--text-tertiary)] font-[500] leading-tight">Multi-Agent AI</span>
          </motion.div>
        )}
        {isMobile && (
          <button onClick={onMobileClose} className="ml-auto p-1.5 rounded-lg hover:bg-[var(--border-default)] text-[var(--text-secondary)] transition-colors">
            <RiCloseLine size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 no-scrollbar">
        <SectionLabel label="Main" />
        <div className="space-y-0.5">
          {mainItems.map(item => <NavItem key={item.href} {...item} />)}
        </div>

        <SectionLabel label="Tools" />
        <div className="space-y-0.5">
          {toolItems.map(item => <NavItem key={item.href} {...item} />)}
        </div>

        <SectionLabel label="Config" />
        <div className="space-y-0.5">
          {settingItems.map(item => <NavItem key={item.href} {...item} />)}
        </div>
      </nav>

      {/* Footer */}
      <div className="flex-shrink-0 border-t border-[var(--border-default)] px-2 py-3 space-y-1">
        {show && user && (
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-[rgba(109,40,217,0.06)] border border-[var(--border-subtle)] mb-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xs font-[700] flex-shrink-0">
              {user?.username?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-[600] text-[var(--text-primary)] truncate leading-tight">{user.full_name ?? user.username}</p>
              <p className="text-[10px] text-[var(--text-tertiary)] truncate leading-tight">{user.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-2.5 py-2.5 rounded-xl text-sm text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/15 transition-all"
        >
          <RiLogoutBoxLine size={16} className="flex-shrink-0" />
          {show && <span className="font-[500]">Sign out</span>}
        </button>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const handleLogout = () => { logout(); router.push("/login"); };

  return (
    <>
      {/* Desktop */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 248 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="relative hidden md:flex flex-col h-screen bg-[var(--surface-sidebar)] border-r border-[var(--border-default)] overflow-hidden shrink-0 shadow-sm"
      >
        <SidebarContent
          collapsed={collapsed} isMobile={false}
          pathname={pathname} user={user} handleLogout={handleLogout}
        />
        {/* Collapse toggle — inside sidebar at bottom */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex items-center justify-center gap-2 mx-2 mb-2 py-2 rounded-xl
            text-xs font-[600] text-[var(--text-tertiary)]
            hover:text-[var(--text-primary)] hover:bg-[var(--border-default)]
            border border-transparent hover:border-[var(--border-default)]
            transition-all"
        >
          {collapsed
            ? <RiArrowRightSLine size={16} />
            : <><RiArrowLeftSLine size={16} /><span>Collapse</span></>
          }
        </button>
      </motion.aside>

      {/* Mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ type: "tween", duration: 0.25, ease: [0.4,0,0.2,1] }}
              className="fixed inset-y-0 left-0 w-64 bg-[var(--surface-sidebar)] border-r border-[var(--border-default)] flex flex-col z-50 md:hidden shadow-2xl"
            >
              <SidebarContent
                collapsed={false} isMobile={true} onMobileClose={onMobileClose}
                pathname={pathname} user={user} handleLogout={handleLogout}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
