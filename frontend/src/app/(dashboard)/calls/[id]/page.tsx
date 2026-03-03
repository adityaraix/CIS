"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, Play, Pause, Brain, Mic, Clock, User, Phone,
  TrendingUp, Loader2, Smile, Frown, Meh, Volume2,
  CheckCircle2, AlertCircle,
} from "lucide-react";
import { callsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import { timeAgo, capitalize, formatDate } from "@/lib/utils";

type Call = {
  id: string;
  customer_name: string;
  customer_phone: string;
  agent_name?: string;
  duration_seconds: number;
  call_type: string;
  status: string;
  sentiment: string;
  escalated: boolean;
  recording_url?: string;
  transcript?: string;
  transcript_summary?: string;
  overall_score?: number;
  created_at: string;
  audit_score?: {
    overall: number;
    empathy: number;
    accuracy: number;
    resolution: number;
    communication: number;
    compliance: number;
    explanation?: string;
    call_highlights?: string[];
    improvement_areas?: string[];
  };
};

function formatDuration(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SENTIMENT_COLOR: Record<string, string> = {
  very_positive: "#10B981",
  positive: "#6366F1",
  neutral: "#94A3B8",
  negative: "#F59E0B",
  very_negative: "#EF4444",
};

// Mock waveform bars
function Waveform({ playing }: { playing: boolean }) {
  const bars = Array.from({ length: 60 }, (_, i) => ({
    h: 20 + Math.random() * 60,
    id: i,
  }));
  return (
    <div className="flex items-center gap-0.5 h-16 w-full">
      {bars.map((b, i) => (
        <motion.div
          key={b.id}
          className="rounded-full flex-1"
          style={{
            background: playing && i < 20 ? "var(--indigo)" : "var(--bg-elevated)",
            height: `${b.h}%`,
          }}
          animate={playing ? { scaleY: [1, 0.6, 1.2, 0.8, 1] } : { scaleY: 1 }}
          transition={{
            duration: 0.8,
            repeat: playing ? Infinity : 0,
            delay: i * 0.02,
          }}
        />
      ))}
    </div>
  );
}

export default function CallDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const queryClient = useQueryClient();
  const [playing, setPlaying] = useState(false);

  const { data: call, isLoading } = useQuery({
    queryKey: ["call", id],
    queryFn: () => callsApi.get(id).then((r) => r.data as Call),
  });

  const auditMutation = useMutation({
    mutationFn: () => callsApi.audit(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["call", id] }),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => <div key={i} className="skeleton h-32 rounded-xl" />)}
      </div>
    );
  }

  if (!call) {
    return (
      <div className="glass-card p-10 text-center">
        <p style={{ color: "var(--text-muted)" }}>Call not found.</p>
      </div>
    );
  }

  const audit = call.audit_score;
  const sentimentColor = SENTIMENT_COLOR[call.sentiment] || "#94A3B8";

  return (
    <div className="flex flex-col gap-4">
      {/* Back + Header */}
      <div className="flex items-start gap-3">
        <button onClick={() => router.back()} className="btn-ghost p-2 rounded-xl mt-0.5">
          <ArrowLeft size={16} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="font-mono text-xs font-bold px-2 py-0.5 rounded"
              style={{ background: "var(--bg-elevated)", color: "var(--indigo)" }}
            >
              {id.slice(0, 8).toUpperCase()}
            </span>
            {call.escalated && <RiskBadge level="high" size="sm" />}
          </div>
          <h1 className="font-jakarta font-bold text-lg mt-1" style={{ color: "var(--text-primary)" }}>
            {call.customer_name} — {capitalize(call.call_type || "Inbound")} Call
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            {call.customer_phone} · {formatDuration(call.duration_seconds || 0)} ·{" "}
            {timeAgo(call.created_at)}
          </p>
        </div>
        <button
          onClick={() => auditMutation.mutate()}
          disabled={auditMutation.isPending}
          className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
        >
          {auditMutation.isPending ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Brain size={12} />
          )}
          AI Audit Call
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Left — Player + Transcript */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          {/* Audio Player */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Volume2 size={14} style={{ color: "var(--indigo)" }} />
              <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                Call Recording
              </h3>
            </div>
            <Waveform playing={playing} />
            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={() => setPlaying(!playing)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all"
                style={{ background: "var(--indigo)", color: "white" }}
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <div className="flex-1">
                <div className="h-1 rounded-full" style={{ background: "var(--bg-elevated)" }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: playing ? "33%" : "0%", background: "var(--indigo)", transition: "width 0.5s" }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    {playing ? "1:24" : "0:00"}
                  </span>
                  <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    {formatDuration(call.duration_seconds || 0)}
                  </span>
                </div>
              </div>
            </div>
            {!call.recording_url && (
              <p className="text-xs mt-2 text-center" style={{ color: "var(--text-muted)" }}>
                Recording preview — actual audio playback requires backend integration
              </p>
            )}
          </div>

          {/* Transcript */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Mic size={14} style={{ color: "var(--indigo)" }} />
              <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                AI Transcript
              </h3>
            </div>
            {call.transcript ? (
              <div
                className="p-4 rounded-xl text-sm leading-relaxed max-h-96 overflow-y-auto"
                style={{
                  background: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                  whiteSpace: "pre-wrap",
                  fontFamily: "var(--font-inter)",
                }}
              >
                {call.transcript}
              </div>
            ) : call.transcript_summary ? (
              <div>
                <p className="text-xs mb-2 font-semibold" style={{ color: "var(--text-muted)" }}>
                  SUMMARY
                </p>
                <div
                  className="p-4 rounded-xl text-sm leading-relaxed"
                  style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                >
                  {call.transcript_summary}
                </div>
              </div>
            ) : (
              <div
                className="p-8 rounded-xl flex flex-col items-center gap-2 text-center"
                style={{ background: "var(--bg-elevated)", border: "1px dashed var(--border)" }}
              >
                <Mic size={28} style={{ color: "var(--text-muted)", opacity: 0.4 }} />
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  No transcript available. Transcription happens automatically when calls are uploaded.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right — Call Info + Scorecard */}
        <div className="flex flex-col gap-4">
          {/* Call Info */}
          <div className="glass-card p-4">
            <p className="text-xs font-bold mb-3" style={{ color: "var(--text-muted)" }}>
              CALL DETAILS
            </p>
            {[
              { label: "Customer", value: call.customer_name, icon: <User size={12} /> },
              { label: "Phone", value: call.customer_phone, icon: <Phone size={12} /> },
              { label: "Agent", value: call.agent_name || "Unknown", icon: <User size={12} /> },
              { label: "Type", value: capitalize(call.call_type || "inbound"), icon: <Phone size={12} /> },
              { label: "Duration", value: formatDuration(call.duration_seconds || 0), icon: <Clock size={12} /> },
              { label: "Date", value: formatDate(call.created_at), icon: <Clock size={12} /> },
            ].map((d, i) => (
              <div
                key={i}
                className="flex items-center gap-2 py-2"
                style={{ borderBottom: i < 5 ? "1px solid var(--border)" : "none" }}
              >
                <span style={{ color: "var(--text-muted)" }}>{d.icon}</span>
                <span className="text-xs w-16 flex-shrink-0" style={{ color: "var(--text-muted)" }}>
                  {d.label}
                </span>
                <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>
                  {d.value}
                </span>
              </div>
            ))}

            {/* Sentiment indicator */}
            <div className="mt-3 p-3 rounded-xl flex items-center gap-3" style={{ background: `${sentimentColor}10` }}>
              {call.sentiment === "very_positive" || call.sentiment === "positive" ? (
                <Smile size={20} style={{ color: sentimentColor }} />
              ) : call.sentiment === "very_negative" || call.sentiment === "negative" ? (
                <Frown size={20} style={{ color: sentimentColor }} />
              ) : (
                <Meh size={20} style={{ color: sentimentColor }} />
              )}
              <div>
                <p className="text-xs font-bold" style={{ color: sentimentColor }}>
                  {capitalize(call.sentiment?.replace("_", " ") || "neutral")}
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>Customer Sentiment</p>
              </div>
            </div>
          </div>

          {/* AI Scorecard */}
          {audit ? (
            <div className="glass-card p-4">
              <div className="flex items-center gap-2 mb-4">
                <Brain size={14} style={{ color: "var(--indigo)" }} />
                <p className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                  AI QUALITY SCORECARD
                </p>
              </div>
              <div className="flex justify-center mb-4">
                <ScoreCircle score={audit.overall} size={80} label="Overall" />
              </div>
              <div className="flex flex-col gap-2 mb-4">
                {[
                  { label: "Empathy", score: audit.empathy },
                  { label: "Accuracy", score: audit.accuracy },
                  { label: "Resolution", score: audit.resolution },
                  { label: "Communication", score: audit.communication },
                  { label: "Compliance", score: audit.compliance },
                ].map((c) => {
                  const color =
                    c.score >= 85 ? "#10B981" : c.score >= 70 ? "#6366F1" : c.score >= 55 ? "#F59E0B" : "#EF4444";
                  return (
                    <div key={c.label} className="flex items-center gap-2">
                      <span className="text-xs w-24 flex-shrink-0" style={{ color: "var(--text-muted)" }}>
                        {c.label}
                      </span>
                      <div
                        className="flex-1 h-1.5 rounded-full overflow-hidden"
                        style={{ background: "var(--bg-elevated)" }}
                      >
                        <motion.div
                          className="h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${c.score}%` }}
                          transition={{ duration: 1, delay: 0.1 }}
                          style={{ background: color }}
                        />
                      </div>
                      <span className="font-mono text-xs font-bold w-6 text-right" style={{ color }}>
                        {Math.round(c.score)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Highlights */}
              {audit.call_highlights && audit.call_highlights.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-bold mb-1.5" style={{ color: "var(--emerald)" }}>
                    HIGHLIGHTS
                  </p>
                  {audit.call_highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-1.5 mb-1">
                      <CheckCircle2 size={10} style={{ color: "var(--emerald)", marginTop: 2, flexShrink: 0 }} />
                      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{h}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Improvement Areas */}
              {audit.improvement_areas && audit.improvement_areas.length > 0 && (
                <div>
                  <p className="text-xs font-bold mb-1.5" style={{ color: "var(--amber)" }}>
                    IMPROVEMENT AREAS
                  </p>
                  {audit.improvement_areas.map((area, i) => (
                    <div key={i} className="flex items-start gap-1.5 mb-1">
                      <AlertCircle size={10} style={{ color: "var(--amber)", marginTop: 2, flexShrink: 0 }} />
                      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{area}</p>
                    </div>
                  ))}
                </div>
              )}

              {audit.explanation && (
                <div
                  className="mt-3 p-3 rounded-lg text-xs leading-relaxed"
                  style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
                >
                  {audit.explanation}
                </div>
              )}
            </div>
          ) : (
            <div
              className="glass-card p-6 flex flex-col items-center gap-2 text-center"
              style={{ border: "1px dashed var(--border)" }}
            >
              <Brain size={28} style={{ color: "var(--text-muted)", opacity: 0.4 }} />
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                No audit yet. Click <strong>AI Audit Call</strong> to analyze.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
