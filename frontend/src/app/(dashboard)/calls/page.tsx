"use client";

import { useState } from "react";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Phone, Search, PhoneCall, Clock, TrendingUp,
  Mic, Play, BarChart2, Smile, Frown, Meh,
} from "lucide-react";
import { callsApi, dashboardApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import { formatDate, formatTime, timeAgo, capitalize } from "@/lib/utils";
import Link from "next/link";

type Call = {
  id: string;
  customer_name: string;
  customer_phone: string;
  agent_id: string;
  agent_name?: string;
  duration_seconds: number;
  call_type: string;
  status: string;
  sentiment: string;
  escalated: boolean;
  recording_url?: string;
  transcript_summary?: string;
  overall_score?: number;
  created_at: string;
};

const SENTIMENT_ICON: Record<string, React.ReactElement> = {
  very_positive: <Smile size={14} style={{ color: "#10B981" }} />,
  positive: <Smile size={14} style={{ color: "#6366F1" }} />,
  neutral: <Meh size={14} style={{ color: "#94A3B8" }} />,
  negative: <Frown size={14} style={{ color: "#F59E0B" }} />,
  very_negative: <Frown size={14} style={{ color: "#EF4444" }} />,
};

const SENTIMENT_COLOR: Record<string, string> = {
  very_positive: "#10B981",
  positive: "#6366F1",
  neutral: "#94A3B8",
  negative: "#F59E0B",
  very_negative: "#EF4444",
};

function formatDuration(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function CallsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sentimentFilter, setSentimentFilter] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["calls", page, sentimentFilter],
    queryFn: () =>
      callsApi.list({ page, page_size: 15 }).then((r) => r.data),
  });

  const { data: sentimentDist } = useQuery({
    queryKey: ["calls-sentiment-dist"],
    queryFn: () => dashboardApi.sentimentDistribution().then((r) => r.data as Record<string, number>),
  });

  const calls: Call[] = (data as { items?: Call[] })?.items || [];
  const total: number = (data as { total?: number })?.total || 0;
  const totalPages = Math.ceil(total / 15);

  const avgDuration = calls.length
    ? Math.round(calls.reduce((s, c) => s + (c.duration_seconds || 0), 0) / calls.length)
    : 0;

  const filtered = calls.filter((c) => {
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      c.customer_name?.toLowerCase().includes(q) ||
      c.customer_phone?.includes(q) ||
      c.agent_name?.toLowerCase().includes(q);
    const matchesSentiment =
      sentimentFilter === "all" || c.sentiment === sentimentFilter;
    return matchesQ && matchesSentiment;
  });

  // Mini sparkline mock data
  const sparkData = Array.from({ length: 12 }, (_, i) => ({
    v: 60 + Math.random() * 35,
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* Stats Row */}
      <div className="stat-grid">
        {[
          {
            label: "Total Calls",
            value: total,
            color: "var(--indigo)",
            icon: <PhoneCall size={16} />,
            trend: null,
          },
          {
            label: "Avg Duration",
            value: formatDuration(avgDuration),
            color: "var(--text-primary)",
            icon: <Clock size={16} />,
            trend: null,
          },
          {
            label: "Escalated",
            value: calls.filter((c) => c.escalated).length,
            color: "var(--crimson)",
            icon: <TrendingUp size={16} />,
            trend: null,
          },
          {
            label: "Transcribed",
            value: calls.filter((c) => c.transcript_summary).length,
            color: "var(--emerald)",
            icon: <Mic size={16} />,
            trend: null,
          },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between mb-2">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${s.color}18`, color: s.color }}
              >
                {s.icon}
              </div>
              {s.trend !== null && (
                <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                  {s.trend}
                </span>
              )}
            </div>
            <p className="font-mono font-bold text-2xl" style={{ color: s.color }}>
              {s.value}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              {s.label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Sentiment Distribution */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 size={15} style={{ color: "var(--indigo)" }} />
          <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
            Sentiment Distribution — Live Calls
          </h3>
        </div>
        <div className="flex gap-3 flex-wrap">
          {[
            { label: "Very Positive", key: "very_positive", color: "#10B981" },
            { label: "Positive",      key: "positive",      color: "#6366F1" },
            { label: "Neutral",       key: "neutral",       color: "#94A3B8" },
            { label: "Negative",      key: "negative",      color: "#F59E0B" },
            { label: "Very Negative", key: "very_negative", color: "#EF4444" },
          ].map((s) => {
            const count = sentimentDist?.[s.key] ?? 0;
            const distTotal = Object.values(sentimentDist ?? {}).reduce((a, b) => a + b, 0);
            const pct = distTotal > 0 ? Math.round((count / distTotal) * 100) : 0;
            return (
              <button
                key={s.key}
                onClick={() => setSentimentFilter(sentimentFilter === s.key ? "all" : s.key)}
                className="flex-1 min-w-[100px] p-3 rounded-xl transition-all"
                style={{
                  background:
                    sentimentFilter === s.key
                      ? `${s.color}20`
                      : "var(--bg-elevated)",
                  border: `1px solid ${sentimentFilter === s.key ? s.color + "50" : "var(--border)"}`,
                }}
              >
                <p className="font-mono font-bold text-xl" style={{ color: s.color }}>
                  {count}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {s.label}
                </p>
                <div
                  className="mt-2 h-1 rounded-full"
                  style={{ background: "var(--bg-card)" }}
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, background: s.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Calls Table */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Phone size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              All Calls
            </h3>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: "rgba(99,102,241,0.15)", color: "var(--indigo)" }}
            >
              {total}
            </span>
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
              placeholder="Search calls..."
              className="nx-input pl-7 text-xs"
              style={{ width: 200, height: 32 }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="nx-table w-full">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Agent</th>
                  <th>Duration</th>
                  <th>Type</th>
                  <th>Sentiment</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((call, i) => (
                  <motion.tr
                    key={call.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                  >
                    <td>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                          {call.customer_name || "Unknown"}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {call.customer_phone}
                        </p>
                      </div>
                    </td>
                    <td className="text-sm" style={{ color: "var(--text-secondary)" }}>
                      {call.agent_name || "—"}
                    </td>
                    <td>
                      <span className="font-mono text-sm" style={{ color: "var(--text-primary)" }}>
                        {formatDuration(call.duration_seconds || 0)}
                      </span>
                    </td>
                    <td>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{
                          background: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {capitalize(call.call_type || "inbound")}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        {SENTIMENT_ICON[call.sentiment] || <Meh size={14} />}
                        <span
                          className="text-xs"
                          style={{
                            color: SENTIMENT_COLOR[call.sentiment] || "var(--text-muted)",
                          }}
                        >
                          {call.sentiment?.replace("_", " ") || "—"}
                        </span>
                      </div>
                    </td>
                    <td>
                      {call.overall_score !== undefined ? (
                        <ScoreCircle score={call.overall_score} size={36} strokeWidth={3} animate={false} />
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>
                    <td>
                      {call.escalated ? (
                        <RiskBadge level="high" size="sm" />
                      ) : (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ background: "rgba(16,185,129,0.15)", color: "var(--emerald)" }}
                        >
                          Normal
                        </span>
                      )}
                    </td>
                    <td className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {timeAgo(call.created_at)}
                    </td>
                    <td>
                      <Link
                        href={`/calls/${call.id}`}
                        className="flex items-center gap-1 text-xs font-semibold transition-colors"
                        style={{ color: "var(--indigo)" }}
                      >
                        <Play size={11} />
                        Review
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4" style={{ borderTop: "1px solid var(--border)" }}>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Page {page} of {totalPages} · {total} calls
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
