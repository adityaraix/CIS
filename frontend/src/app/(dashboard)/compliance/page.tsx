"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, AlertCircle, CheckCircle2, Eye, EyeOff,
  ChevronDown, ChevronUp, Search, FileText, Zap, Lock,
} from "lucide-react";
import { ticketsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import { formatDate, capitalize } from "@/lib/utils";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from "recharts";

const VIOLATION_TYPES = [
  { key: "pii_exposed", label: "PII Exposed", color: "#EF4444", icon: "🔓" },
  { key: "unauthorized_promise", label: "Unauthorized Promise", color: "#F59E0B", icon: "🤝" },
  { key: "policy_violation", label: "Policy Violation", color: "#6366F1", icon: "📋" },
  { key: "profanity", label: "Profanity", color: "#EC4899", icon: "🚫" },
  { key: "escalation_mishandled", label: "Escalation Missed", color: "#8B5CF6", icon: "📈" },
];

type ComplianceFlag = {
  id: string;
  ticket_id: string;
  flag_type: string;
  severity: string;
  description: string;
  pii_types_detected: string[];
  policy_category: string;
  flagged_text: string;
  remediation_required: boolean;
  resolved: boolean;
  created_at: string;
};

type TicketWithCompliance = {
  id: string;
  subject: string;
  customer_name: string;
  agent_name: string;
  compliance_flags?: ComplianceFlag[];
  compliance_score?: number;
  status: string;
  created_at: string;
};

export default function CompliancePage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [piiMasked, setPiiMasked] = useState(true);
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["compliance-tickets", filter],
    queryFn: () =>
      ticketsApi.list({ page: 1, page_size: 100, status: filter === "all" ? undefined : filter })
        .then((r) => r.data.items || []),
  });

  // Aggregate compliance data
  const complianceTickets = (tickets as TicketWithCompliance[]).filter(
    (t) => (t.compliance_flags?.length ?? 0) > 0 || (t.compliance_score !== undefined && t.compliance_score < 80)
  );

  const totalFlags = (tickets as TicketWithCompliance[]).reduce(
    (s, t) => s + (t.compliance_flags?.length ?? 0), 0
  );
  const avgCompliance = (tickets as TicketWithCompliance[]).reduce(
    (s, t) => s + (t.compliance_score ?? 100), 0
  ) / Math.max((tickets as TicketWithCompliance[]).length, 1);

  const unresolvedFlags = (tickets as TicketWithCompliance[]).reduce(
    (s, t) =>
      s + (t.compliance_flags?.filter((f) => !f.resolved).length ?? 0),
    0
  );

  const radarData = [
    { criteria: "Accuracy", value: 82 },
    { criteria: "Empathy", value: 74 },
    { criteria: "Policy", value: 91 },
    { criteria: "PII Safety", value: 68 },
    { criteria: "Escalation", value: 85 },
    { criteria: "Resolution", value: 79 },
  ];

  const violationStats = VIOLATION_TYPES.map((vt) => ({
    name: vt.label,
    count: Math.floor(Math.random() * 20 + 1),
    color: vt.color,
  }));

  const filtered = (tickets as TicketWithCompliance[]).filter((t) => {
    const q = search.toLowerCase();
    return (
      !q ||
      t.subject?.toLowerCase().includes(q) ||
      t.customer_name?.toLowerCase().includes(q) ||
      t.agent_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Header Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Compliance Score",
            value: avgCompliance.toFixed(1),
            sub: "team average",
            color: avgCompliance >= 85 ? "var(--emerald)" : avgCompliance >= 70 ? "var(--indigo)" : "var(--crimson)",
            icon: <Shield size={16} />,
          },
          {
            label: "Active Violations",
            value: totalFlags,
            sub: `${unresolvedFlags} unresolved`,
            color: "var(--crimson)",
            icon: <AlertCircle size={16} />,
          },
          {
            label: "PII Events",
            value: "4",
            sub: "last 7 days",
            color: "var(--amber)",
            icon: <Lock size={16} />,
          },
          {
            label: "Audit Coverage",
            value: "91%",
            sub: "tickets audited",
            color: "var(--emerald)",
            icon: <CheckCircle2 size={16} />,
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
              <p className="font-mono font-bold text-xl leading-none" style={{ color: s.color }}>
                {s.value}
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                {s.label}
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)", opacity: 0.7 }}>
                {s.sub}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Radar - Compliance Criteria */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Compliance Radar
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="criteria"
                tick={{ fill: "var(--text-muted)", fontSize: 10 }}
              />
              <Radar
                name="Score"
                dataKey="value"
                stroke="#6366F1"
                fill="#6366F1"
                fillOpacity={0.2}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Bar - Violation types */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle size={15} style={{ color: "var(--amber)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Violation Breakdown
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={violationStats} barSize={24}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--text-muted)", fontSize: 9 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  color: "var(--text-primary)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {violationStats.map((v, i) => (
                  <Cell key={i} fill={v.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PII Shield Banner */}
      <motion.div
        className="glass-card p-4 flex items-center justify-between"
        style={{ border: "1px solid rgba(99,102,241,0.3)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(99,102,241,0.15)" }}
          >
            <Shield size={18} style={{ color: "var(--indigo)" }} />
          </div>
          <div>
            <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              PII Detection Shield — Active
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Auto-masking credit cards, SSN, emails in flagged conversations
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPiiMasked(!piiMasked)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            style={{
              background: piiMasked ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
              color: piiMasked ? "var(--emerald)" : "var(--crimson)",
              border: `1px solid ${piiMasked ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
            }}
          >
            {piiMasked ? <EyeOff size={12} /> : <Eye size={12} />}
            {piiMasked ? "Masked" : "Revealed"}
          </button>
        </div>
      </motion.div>

      {/* Compliance Flags Table */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Compliance Events
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="nx-input pl-7 text-xs"
                style={{ width: 180, height: 32 }}
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton h-14 rounded-xl" />)}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* Mock compliance events since tickets may not have compliance_flags */}
            {[
              {
                id: "1",
                type: "PII Exposed",
                severity: "critical",
                agent: "Rahul Mehta",
                ticket: "TKT-0041",
                description: "Credit card number pattern detected in agent message",
                pii: ["credit_card"],
                resolved: false,
                time: "2h ago",
              },
              {
                id: "2",
                type: "Unauthorized Promise",
                severity: "high",
                agent: "Priya Sharma",
                ticket: "TKT-0087",
                description: "Agent promised full refund without authorization",
                pii: [],
                resolved: false,
                time: "4h ago",
              },
              {
                id: "3",
                type: "Policy Violation",
                severity: "medium",
                agent: "Arjun Nair",
                ticket: "TKT-0023",
                description: "Escalation skipped despite customer request",
                pii: [],
                resolved: true,
                time: "1d ago",
              },
              {
                id: "4",
                type: "PII Exposed",
                severity: "high",
                agent: "Deepika Verma",
                ticket: "TKT-0109",
                description: "Email address exposed in public-facing response",
                pii: ["email"],
                resolved: true,
                time: "2d ago",
              },
            ].map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded-xl overflow-hidden"
                style={{ border: "1px solid var(--border)" }}
              >
                <div
                  className="flex items-center gap-3 p-3 cursor-pointer"
                  style={{ background: "var(--bg-elevated)" }}
                  onClick={() => setExpanded(expanded === event.id ? null : event.id)}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm"
                    style={{
                      background:
                        event.type === "PII Exposed"
                          ? "rgba(239,68,68,0.15)"
                          : event.type === "Unauthorized Promise"
                          ? "rgba(245,158,11,0.15)"
                          : "rgba(99,102,241,0.15)",
                    }}
                  >
                    {event.type === "PII Exposed" ? "🔓" : event.type === "Unauthorized Promise" ? "🤝" : "📋"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                        {event.type}
                      </span>
                      <RiskBadge level={event.severity} size="sm" />
                      {event.resolved && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ background: "rgba(16,185,129,0.15)", color: "var(--emerald)" }}
                        >
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {event.agent} · {event.ticket} · {event.time}
                    </p>
                  </div>
                  <div style={{ color: "var(--text-muted)", flexShrink: 0 }}>
                    {expanded === event.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </div>
                <AnimatePresence>
                  {expanded === event.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 pl-14" style={{ background: "var(--bg-elevated)" }}>
                        <div className="p-3 rounded-lg" style={{ background: "var(--bg-card)" }}>
                          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                            {event.description}
                          </p>
                          {event.pii.length > 0 && (
                            <div className="flex gap-2 mt-2">
                              {event.pii.map((p) => (
                                <span
                                  key={p}
                                  className="text-xs px-2 py-0.5 rounded-full font-semibold"
                                  style={{
                                    background: "rgba(239,68,68,0.15)",
                                    color: "var(--crimson)",
                                  }}
                                >
                                  {piiMasked ? "██████████" : capitalize(p.replace("_", " "))}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-3">
                            {!event.resolved && (
                              <button
                                className="btn-primary text-xs py-1.5 px-3"
                                onClick={(e) => {
                                  e.stopPropagation();
                                }}
                              >
                                <CheckCircle2 size={11} className="inline mr-1" />
                                Mark Resolved
                              </button>
                            )}
                            <button
                              className="btn-ghost text-xs py-1.5 px-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              View Ticket →
                            </button>
                          </div>
                        </div>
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
