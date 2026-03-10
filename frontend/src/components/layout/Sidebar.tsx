"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Ticket, PhoneCall, BarChart3,
  ShieldCheck, Bell, BookOpen, Settings, LogOut,
  ChevronLeft, Zap, Users,
} from "lucide-react";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard",   icon: LayoutDashboard, label: "Command Center",  badge: null },
  { href: "/tickets",     icon: Ticket,          label: "Tickets",         badge: null },
  { href: "/calls",       icon: PhoneCall,       label: "Calls",           badge: null },
  { href: "/analytics",   icon: BarChart3,       label: "Analytics",       badge: null },
  { href: "/compliance",  icon: ShieldCheck,     label: "Compliance",      badge: null },
  { href: "/alerts",      icon: Bell,            label: "Alerts",          badge: "3" },
  { href: "/knowledge",   icon: BookOpen,        label: "Knowledge Base",  badge: null },
  { href: "/customers",   icon: Users,           label: "Customers",       badge: null },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = () => {
    clearAuth();
    router.push("/");
  };

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 72 : 240 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="flex flex-col h-screen sticky top-0 z-40 overflow-hidden"
      style={{
        background: "var(--bg-panel)",
        borderRight: "1px solid var(--border)",
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-4 py-5"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div
          className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center glow-indigo"
          style={{ background: "linear-gradient(135deg, #6366F1, #a78bfa)" }}
        >
          <Zap size={18} className="text-white" />
        </div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              <p className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                SigNity
              </p>
              <p className="gradient-text font-jakarta font-extrabold text-base leading-none">
                NexaAI
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label, badge }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href}>
              <motion.div
                className={cn("nav-item relative", active && "active")}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="relative flex-shrink-0">
                  <Icon
                    size={18}
                    style={{ color: active ? "#a5b4fc" : "var(--text-secondary)" }}
                  />
                  {badge && (
                    <span
                      className="absolute -top-2 -right-2 w-4 h-4 rounded-full text-white flex items-center justify-center"
                      style={{ background: "var(--crimson)", fontSize: "0.6rem", fontWeight: 700 }}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <AnimatePresence>
                  {!sidebarCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -5 }}
                      transition={{ duration: 0.15 }}
                      className="text-sm font-medium truncate"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom: User + Toggle */}
      <div style={{ borderTop: "1px solid var(--border)", padding: "12px 8px", display: "flex", flexDirection: "column", gap: "4px" }}>
        {/* Settings */}
        <Link href="/settings">
          <div className="nav-item">
            <Settings size={18} style={{ color: "var(--text-secondary)", flexShrink: 0 }} />
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-sm"
                >
                  Settings
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Link>

        {/* User avatar */}
        <div className="nav-item" style={{ cursor: "default" }}>
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: "var(--indigo)", color: "white" }}
          >
            {user?.full_name?.charAt(0) ?? "U"}
          </div>
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                  {user?.full_name ?? "User"}
                </p>
                <p className="text-xs capitalize" style={{ color: "var(--text-muted)" }}>
                  {user?.role ?? "agent"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="nav-item w-full text-left"
          style={{ color: "var(--crimson)" }}
        >
          <LogOut size={16} style={{ flexShrink: 0 }} />
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          className="nav-item w-full justify-center mt-1"
        >
          <motion.div
            animate={{ rotate: sidebarCollapsed ? 180 : 0 }}
            transition={{ duration: 0.25 }}
          >
            <ChevronLeft size={16} />
          </motion.div>
        </button>
      </div>
    </motion.aside>
  );
}
