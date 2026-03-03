"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { CopilotPanel } from "@/components/layout/CopilotPanel";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { usePathname } from "next/navigation";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard":  "Command Center",
  "/tickets":    "Ticket Intelligence",
  "/calls":      "Call Analytics",
  "/analytics":  "Analytics & Coaching",
  "/compliance": "Trust & Compliance",
  "/alerts":     "Smart Alerts",
  "/knowledge":  "Knowledge Base",
  "/customers":  "Customers",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { copilotOpen } = useUIStore();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  const title =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/tickets/") ? "Ticket Detail" :
     pathname.startsWith("/calls/") ? "Call Review" : "");

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--bg-base)" }}>
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header title={title} />

        <div className="flex flex-1 overflow-hidden">
          {/* Main content */}
          <main className="flex-1 overflow-y-auto p-6">
            {children}
          </main>

          {/* Copilot panel */}
          <CopilotPanel />
        </div>
      </div>
    </div>
  );
}
