"use client";

import { useState } from "react";
import type { ReactElement } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Search, TrendingDown, TrendingUp, Brain, ChevronDown,
  ChevronUp, AlertCircle, CheckCircle2, Loader2, Zap, Activity,
  Phone, MessageSquare, BarChart2,
} from "lucide-react";
import { customersApi, alertsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import { timeAgo, capitalize } from "@/lib/utils";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tier?: string;
  ticket_count: number;
  call_count: number;
  avg_sentiment: string;
  last_contact: string;
  churn_risk?: string;
  churn_risk_score?: number;
  insight?: {
    sentiment_trend: string;
    recurring_themes: string[];
    unresolved_issues: string[];
    recommended_actions: string[];
    risk_level: string;
    ai_summary: string;
  };
};

const TIER_COLOR: Record<string, string> = {
  enterprise: "#6366F1",
  pro: "#10B981",
  standard: "#94A3B8",
  free: "#475569",
};

const TREND_ICON: Record<string, ReactElement> = {
  improving: <TrendingUp size={13} style={{ color: "#10B981" }} />,
  stable: <Activity size={13} style={{ color: "#94A3B8" }} />,
  declining: <TrendingDown size={13} style={{ color: "#EF4444" }} />,
};

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () =>
      customersApi.list({ page: 1, page_size: 50 }).then((r) => {
        const d = r.data as { items?: Customer[] } | Customer[];
        return Array.isArray(d) ? d : (d.items || []);
      }),
  });

  const churnMutation = useMutation({
    mutationFn: (cid: string) => alertsApi.analyzeChurn(cid),
    onSuccess: (_, cid) => {
      setAnalyzingId(null);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: () => setAnalyzingId(null),
  });

  const patternMutation = useMutation({
    mutationFn: (cid: string) => alertsApi.analyzePatterns(cid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  const filtered = (customers as Customer[]).filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  });

  const atRiskCount = (customers as Customer[]).filter(
    (c) => c.churn_risk === "high" || c.churn_risk === "critical"
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Total Customers",
            value: (customers as Customer[]).length,
            color: "var(--indigo)",
            icon: <Users size={16} />,
          },
          {
            label: "At Churn Risk",
            value: atRiskCount,
            color: "var(--crimson)",
            icon: <AlertCircle size={16} />,
          },
          {
            label: "Analyzed",
            value: (customers as Customer[]).filter((c) => c.insight).length,
            color: "var(--emerald)",
            icon: <Brain size={16} />,
          },
          {
            label: "Avg Tickets",
            value: (customers as Customer[]).length
              ? Math.round(
                  (customers as Customer[]).reduce((s, c) => s + (c.ticket_count || 0), 0) /
                    (customers as Customer[]).length
                )
              : 0,
            color: "var(--amber)",
            icon: <BarChart2 size={16} />,
          },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-4 flex items-center gap-3"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${s.color}18`, color: s.color }}
            >
              {s.icon}
            </div>
            <div>
              <p className="font-mono font-bold text-2xl leading-none" style={{ color: s.color }}>
                {s.value}
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Customer List */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Customer Intelligence
            </h3>
          </div>
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="nx-input pl-7 text-xs"
              style={{ width: 200, height: 32 }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <Users size={36} style={{ color: "var(--text-muted)", opacity: 0.3, margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>No customers found.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((customer, i) => (
              <motion.div
                key={customer.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-xl overflow-hidden"
                style={{ border: "1px solid var(--border)" }}
              >
                {/* Customer Row */}
                <div
                  className="flex items-center gap-3 p-3 cursor-pointer transition-colors"
                  style={{ background: "var(--bg-elevated)" }}
                  onClick={() => setExpanded(expanded === customer.id ? null : customer.id)}
                >
                  {/* Avatar */}
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
                    style={{
                      background: "rgba(99,102,241,0.2)",
                      color: "var(--indigo)",
                    }}
                  >
                    {customer.name?.charAt(0) || "?"}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                        {customer.name}
                      </p>
                      {customer.tier && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{
                            background: `${TIER_COLOR[customer.tier] || "#94A3B8"}18`,
                            color: TIER_COLOR[customer.tier] || "#94A3B8",
                          }}
                        >
                          {capitalize(customer.tier)}
                        </span>
                      )}
                      {customer.churn_risk && customer.churn_risk !== "low" && (
                        <RiskBadge level={customer.churn_risk} size="sm" pulse />
                      )}
                    </div>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {customer.email}
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="text-center">
                      <div className="flex items-center gap-1">
                        <MessageSquare size={11} style={{ color: "var(--text-muted)" }} />
                        <span className="font-mono text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          {customer.ticket_count || 0}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>tickets</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center gap-1">
                        <Phone size={11} style={{ color: "var(--text-muted)" }} />
                        <span className="font-mono text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          {customer.call_count || 0}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>calls</p>
                    </div>
                    {customer.churn_risk_score !== undefined && (
                      <div className="text-center">
                        <span
                          className="font-mono text-sm font-bold"
                          style={{
                            color:
                              customer.churn_risk_score > 0.7
                                ? "var(--crimson)"
                                : customer.churn_risk_score > 0.4
                                ? "var(--amber)"
                                : "var(--emerald)",
                          }}
                        >
                          {Math.round(customer.churn_risk_score * 100)}%
                        </span>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>churn risk</p>
                      </div>
                    )}
                    {expanded === customer.id ? (
                      <ChevronUp size={14} style={{ color: "var(--text-muted)" }} />
                    ) : (
                      <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
                    )}
                  </div>
                </div>

                {/* Expanded — AI Insights */}
                <AnimatePresence>
                  {expanded === customer.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4" style={{ borderTop: "1px solid var(--border)" }}>
                        {customer.insight ? (
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {/* Summary */}
                            <div
                              className="p-3 rounded-xl"
                              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <Brain size={12} style={{ color: "var(--indigo)" }} />
                                <span className="text-xs font-bold" style={{ color: "var(--indigo)" }}>
                                  AI Summary
                                </span>
                                <span className="flex items-center gap-1 ml-auto">
                                  {TREND_ICON[customer.insight.sentiment_trend]}
                                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                                    {capitalize(customer.insight.sentiment_trend)}
                                  </span>
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                                {customer.insight.ai_summary}
                              </p>
                            </div>

                            {/* Themes + Actions */}
                            <div className="flex flex-col gap-2">
                              {customer.insight.recurring_themes?.length > 0 && (
                                <div>
                                  <p className="text-xs font-bold mb-1.5" style={{ color: "var(--text-muted)" }}>
                                    RECURRING THEMES
                                  </p>
                                  <div className="flex gap-1.5 flex-wrap">
                                    {customer.insight.recurring_themes.map((t, j) => (
                                      <span
                                        key={j}
                                        className="text-xs px-2 py-0.5 rounded-full"
                                        style={{
                                          background: "rgba(99,102,241,0.1)",
                                          color: "var(--indigo)",
                                        }}
                                      >
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {customer.insight.recommended_actions?.length > 0 && (
                                <div>
                                  <p className="text-xs font-bold mb-1.5" style={{ color: "var(--text-muted)" }}>
                                    RECOMMENDED ACTIONS
                                  </p>
                                  <div className="flex flex-col gap-1">
                                    {customer.insight.recommended_actions.slice(0, 3).map((a, j) => (
                                      <div key={j} className="flex items-start gap-1.5">
                                        <Zap size={10} style={{ color: "var(--emerald)", marginTop: 2, flexShrink: 0 }} />
                                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{a}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                              No AI analysis yet for this customer.
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setAnalyzingId(customer.id);
                                  churnMutation.mutate(customer.id);
                                }}
                                disabled={churnMutation.isPending && analyzingId === customer.id}
                                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
                              >
                                {churnMutation.isPending && analyzingId === customer.id ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : (
                                  <AlertCircle size={11} />
                                )}
                                Churn Analysis
                              </button>
                              <button
                                onClick={() => patternMutation.mutate(customer.id)}
                                disabled={patternMutation.isPending}
                                className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1.5"
                              >
                                {patternMutation.isPending ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : (
                                  <Brain size={11} />
                                )}
                                Pattern Analysis
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
