"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Bell, Sparkles, X } from "lucide-react";
import { searchApi } from "@/lib/api";
import { useUIStore } from "@/store/uiStore";

export function Header({ title }: { title?: string }) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const { copilotOpen, setCopilotOpen } = useUIStore();
  const router = useRouter();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      router.push(`/search?q=${encodeURIComponent(query)}`);
    } finally {
      setSearching(false);
    }
  };

  return (
    <header
      className="flex items-center justify-between px-6 py-3 sticky top-0 z-30"
      style={{
        background: "rgba(10,15,30,0.85)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      {/* Page title */}
      <div>
        {title && (
          <h1
            className="font-jakarta font-bold text-lg"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </h1>
        )}
      </div>

      {/* Search bar */}
      <form
        onSubmit={handleSearch}
        className="flex-1 max-w-lg mx-6 relative"
      >
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2"
          style={{ color: "var(--text-muted)" }}
        />
        <input
          className="nx-input pl-9 pr-4"
          placeholder='Search tickets, agents, customers… e.g. "escalations last week"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2"
          >
            <X size={14} style={{ color: "var(--text-muted)" }} />
          </button>
        )}
      </form>

      {/* Actions */}
      <div className="flex items-center gap-3">
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div className="live-dot" />
          <span className="text-xs font-mono" style={{ color: "var(--emerald)" }}>
            LIVE
          </span>
        </div>

        {/* Notifications */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="relative w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
        >
          <Bell size={16} style={{ color: "var(--text-secondary)" }} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: "var(--crimson)" }}
          />
        </motion.button>

        {/* Copilot toggle */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setCopilotOpen(!copilotOpen)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
          style={{
            background: copilotOpen
              ? "linear-gradient(135deg, #6366F1, #a78bfa)"
              : "var(--bg-elevated)",
            border: `1px solid ${copilotOpen ? "transparent" : "var(--border)"}`,
            color: copilotOpen ? "white" : "var(--text-secondary)",
            boxShadow: copilotOpen ? "0 0 20px rgba(99,102,241,0.4)" : "none",
          }}
        >
          <Sparkles size={14} />
          <span>AI Copilot</span>
        </motion.button>
      </div>
    </header>
  );
}
