"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Zap, ChevronDown, ChevronUp, CheckCircle2,
  Clock, AlertCircle, Search, Plus, RefreshCw, Loader2,
  FileText, TrendingUp, Brain,
} from "lucide-react";
import { knowledgeApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { capitalize } from "@/lib/utils";

type KnowledgeGap = {
  gap_id: string;
  topic: string;
  gap_type: string;
  frequency: number;
  priority: string;
  status: string;
  suggested_article_title: string;
  suggested_article_content: string;
  evidence_ticket_ids: string[];
  created_at: string;
};

const GAP_TYPE_ICON: Record<string, string> = {
  missing_article: "📄",
  outdated_article: "⏰",
  incomplete_article: "✏️",
};

const STATUS_COLOR: Record<string, string> = {
  open: "var(--amber)",
  in_progress: "var(--indigo)",
  resolved: "var(--emerald)",
};

export default function KnowledgePage() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "in_progress" | "resolved">("all");
  const [analyzeResult, setAnalyzeResult] = useState<{ tickets_analyzed: number; gaps_found: number } | null>(null);
  const queryClient = useQueryClient();

  const { data: gaps = [], isLoading } = useQuery({
    queryKey: ["knowledge-gaps", filter],
    queryFn: () =>
      knowledgeApi.listGaps().then((r) => {
        const all = r.data as KnowledgeGap[];
        return filter === "all" ? all : all.filter((g) => g.status === filter);
      }),
  });

  const analyzeMutation = useMutation({
    mutationFn: () => knowledgeApi.analyzeGaps({ days: 30 }),
    onSuccess: (res) => {
      const data = res.data;
      setAnalyzeResult({ tickets_analyzed: data.tickets_analyzed, gaps_found: data.gaps_found });
      queryClient.invalidateQueries({ queryKey: ["knowledge-gaps"] });
      setTimeout(() => setAnalyzeResult(null), 6000);
    },
    onError: () => setAnalyzeResult(null),
  });

  const markInProgress = useMutation({
    mutationFn: (id: string) => knowledgeApi.markInProgress(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["knowledge-gaps"] }),
  });

  const markResolved = useMutation({
    mutationFn: (id: string) => knowledgeApi.markResolved(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["knowledge-gaps"] }),
  });

  const openCount = (gaps as KnowledgeGap[]).filter((g) => g.status === "open").length;
  const criticalCount = (gaps as KnowledgeGap[]).filter((g) => g.priority === "critical" || g.priority === "high").length;
  const resolvedCount = (gaps as KnowledgeGap[]).filter((g) => g.status === "resolved").length;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Open Gaps", value: openCount, color: "var(--amber)", icon: <AlertCircle size={16} /> },
          { label: "High Priority", value: criticalCount, color: "var(--crimson)", icon: <TrendingUp size={16} /> },
          { label: "Total Detected", value: (gaps as KnowledgeGap[]).length, color: "var(--indigo)", icon: <BookOpen size={16} /> },
          { label: "Resolved", value: resolvedCount, color: "var(--emerald)", icon: <CheckCircle2 size={16} /> },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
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

      {/* AI Analysis + Filters */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain size={16} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              AI Knowledge Gap Detector
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {(["all", "open", "in_progress", "resolved"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                  style={{
                    background: filter === f ? "var(--indigo)" : "var(--bg-elevated)",
                    color: filter === f ? "white" : "var(--text-secondary)",
                  }}
                >
                  {f === "in_progress" ? "In Progress" : capitalize(f)}
                </button>
              ))}
            </div>
            <button
              onClick={() => analyzeMutation.mutate()}
              disabled={analyzeMutation.isPending}
              className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
            >
              {analyzeMutation.isPending ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Zap size={12} />
              )}
              Run Analysis
            </button>
          </div>
        </div>

        <div
          className="p-3 rounded-xl text-xs flex items-start gap-2"
          style={{
            background: "rgba(99,102,241,0.08)",
            border: "1px solid rgba(99,102,241,0.2)",
            color: "var(--text-secondary)",
          }}
        >
          <Brain size={13} style={{ color: "var(--indigo)", flexShrink: 0, marginTop: 1 }} />
          <span>
            AI scans tickets with accuracy scores below 60% over the last 30 days, identifies recurring topics where
            agents struggled, and auto-drafts Knowledge Base articles for each gap detected.
          </span>
        </div>

        {/* Analysis result feedback */}
        {analyzeResult && (
          <div
            className="mt-3 p-3 rounded-xl text-xs font-semibold flex items-center gap-2"
            style={{
              background: analyzeResult.gaps_found > 0 ? "rgba(99,102,241,0.12)" : "rgba(245,158,11,0.1)",
              border: `1px solid ${analyzeResult.gaps_found > 0 ? "rgba(99,102,241,0.3)" : "rgba(245,158,11,0.3)"}`,
              color: analyzeResult.gaps_found > 0 ? "var(--indigo)" : "var(--amber)",
            }}
          >
            {analyzeResult.gaps_found > 0
              ? `Analysis complete — scanned ${analyzeResult.tickets_analyzed} tickets, found ${analyzeResult.gaps_found} new gap${analyzeResult.gaps_found !== 1 ? "s" : ""}`
              : `Analysis complete — scanned ${analyzeResult.tickets_analyzed} ticket${analyzeResult.tickets_analyzed !== 1 ? "s" : ""}. No new gaps detected (all accuracy scores above threshold).`}
          </div>
        )}
      </div>

      {/* Gap Cards */}
      <div className="flex flex-col gap-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <div key={i} className="skeleton h-24 rounded-xl" />)
        ) : (gaps as KnowledgeGap[]).length === 0 ? (
          <div
            className="glass-card p-10 flex flex-col items-center justify-center gap-3"
          >
            <BookOpen size={40} style={{ color: "var(--text-muted)", opacity: 0.4 }} />
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              No knowledge gaps detected yet. Run an analysis to scan recent tickets.
            </p>
            <button
              onClick={() => analyzeMutation.mutate()}
              className="btn-primary text-sm px-4 py-2 flex items-center gap-2"
            >
              <Zap size={14} /> Scan Now
            </button>
          </div>
        ) : (
          (gaps as KnowledgeGap[]).map((gap, i) => (
            <motion.div
              key={gap.gap_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass-card overflow-hidden"
            >
              {/* Gap Header */}
              <div
                className="p-4 flex items-start gap-3 cursor-pointer"
                onClick={() => setExpanded(expanded === gap.gap_id ? null : gap.gap_id)}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                  style={{ background: "var(--bg-elevated)" }}
                >
                  {GAP_TYPE_ICON[gap.gap_type] || "📚"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                      {gap.topic}
                    </h4>
                    <RiskBadge level={gap.priority} size="sm" />
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{
                        background: `${STATUS_COLOR[gap.status]}18`,
                        color: STATUS_COLOR[gap.status],
                      }}
                    >
                      {gap.status === "in_progress" ? "In Progress" : capitalize(gap.status)}
                    </span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                    {capitalize(gap.gap_type.replace("_", " "))} · {gap.frequency} tickets affected
                  </p>
                  <p className="text-xs mt-0.5 font-medium" style={{ color: "var(--indigo)" }}>
                    💡 {gap.suggested_article_title}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className="font-mono font-bold text-sm px-2 py-0.5 rounded-lg"
                    style={{ background: "var(--bg-elevated)", color: "var(--amber)" }}
                  >
                    ×{gap.frequency}
                  </span>
                  {expanded === gap.gap_id ? (
                    <ChevronUp size={15} style={{ color: "var(--text-muted)" }} />
                  ) : (
                    <ChevronDown size={15} style={{ color: "var(--text-muted)" }} />
                  )}
                </div>
              </div>

              {/* Expanded — AI Drafted Article */}
              <AnimatePresence>
                {expanded === gap.gap_id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div
                      className="p-4 pt-0 flex flex-col gap-3"
                      style={{ borderTop: "1px solid var(--border)" }}
                    >
                      {/* Ticket Evidence */}
                      {gap.evidence_ticket_ids?.length > 0 && (
                        <div className="flex gap-2 flex-wrap mt-2">
                          <span className="text-xs" style={{ color: "var(--text-muted)" }}>Evidence tickets:</span>
                          {gap.evidence_ticket_ids.slice(0, 5).map((tid) => (
                            <span
                              key={tid}
                              className="font-mono text-xs px-2 py-0.5 rounded"
                              style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                            >
                              {tid.slice(0, 8)}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* AI Draft Article */}
                      <div
                        className="p-4 rounded-xl"
                        style={{ background: "var(--bg-elevated)", border: "1px solid rgba(99,102,241,0.2)" }}
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <FileText size={13} style={{ color: "var(--indigo)" }} />
                          <p className="text-xs font-bold" style={{ color: "var(--indigo)" }}>
                            AI-Drafted KB Article
                          </p>
                        </div>
                        <p
                          className="font-semibold text-sm mb-2"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {gap.suggested_article_title}
                        </p>
                        <p
                          className="text-xs leading-relaxed"
                          style={{ color: "var(--text-secondary)", whiteSpace: "pre-line" }}
                        >
                          {gap.suggested_article_content?.slice(0, 600)}
                          {(gap.suggested_article_content?.length || 0) > 600 ? "…" : ""}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        {gap.status === "open" && (
                          <button
                            onClick={() => markInProgress.mutate(gap.gap_id)}
                            disabled={markInProgress.isPending}
                            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
                          >
                            {markInProgress.isPending ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Clock size={11} />
                            )}
                            Start Writing
                          </button>
                        )}
                        {gap.status === "in_progress" && (
                          <button
                            onClick={() => markResolved.mutate(gap.gap_id)}
                            disabled={markResolved.isPending}
                            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
                            style={{ background: "var(--emerald)" }}
                          >
                            {markResolved.isPending ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={11} />
                            )}
                            Mark Published
                          </button>
                        )}
                        <button className="btn-ghost text-xs py-2 px-4">
                          Copy Draft
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
