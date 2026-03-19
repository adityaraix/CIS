"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart2, Users, TrendingUp, Loader2, Zap, Award, AlertCircle,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, CartesianGrid, ReferenceLine, Cell,
} from "recharts";
import { dashboardApi, reportsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import { capitalize } from "@/lib/utils";

const RANGE_OPTIONS = [
  { label: "14 days", days: 14 },
  { label: "30 days", days: 30 },
  { label: "60 days", days: 60 },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState(30);
  const [reportGenerated, setReportGenerated] = useState<{ insights?: string; anomalies?: { description: string }[] } | null>(null);

  const { data: trends = [] } = useQuery({
    queryKey: ["trends", range],
    queryFn: () => dashboardApi.escalationTrends(range).then((r) => r.data),
  });

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["leaderboard-full"],
    queryFn: () => dashboardApi.leaderboard(50).then((r) => r.data),
  });

  const { data: teamData } = useQuery({
    queryKey: ["team-comparison"],
    queryFn: () => dashboardApi.teamComparison().then((r) => r.data),
  });

  const { data: coachingPlans = [] } = useQuery({
    queryKey: ["coaching-plans"],
    queryFn: () => dashboardApi.teamCoachingPlan().then((r) => r.data),
  });

  const generateWeekly = useMutation({
    mutationFn: () => reportsApi.generateWeekly(),
    onSuccess: (res) => setReportGenerated(res.data),
  });

  // Scatter chart quadrant data
  const scatterData = (leaderboard as { agent_id: string; agent_name: string; avg_score: number; ticket_count: number }[]).map((a) => ({
    x: a.ticket_count,
    y: a.avg_score,
    name: a.agent_name,
    id: a.agent_id,
  }));

  const avgScore = scatterData.length
    ? scatterData.reduce((s, d) => s + d.y, 0) / scatterData.length
    : 75;
  const avgTickets = scatterData.length
    ? scatterData.reduce((s, d) => s + d.x, 0) / scatterData.length
    : 10;

  const getQuadrant = (x: number, y: number) => {
    if (x >= avgTickets && y >= avgScore) return { label: "⭐ Stars", color: "#10B981" };
    if (x < avgTickets && y >= avgScore)  return { label: "📈 Underutilized", color: "#6366F1" };
    if (x >= avgTickets && y < avgScore)  return { label: "📚 Needs Coaching", color: "#F59E0B" };
    return { label: "🚨 Priority Coaching", color: "#EF4444" };
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Quality Trend Chart */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold" style={{ color: "var(--text-primary)" }}>
              Quality Trend
            </h3>
          </div>
          <div className="flex gap-1">
            {RANGE_OPTIONS.map((o) => (
              <button
                key={o.days}
                onClick={() => setRange(o.days)}
                className="px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: range === o.days ? "var(--indigo)" : "var(--bg-elevated)",
                  color: range === o.days ? "white" : "var(--text-secondary)",
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={trends}>
            <defs>
              <linearGradient id="gtotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tick={{ fill: "#475569", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => v?.slice(5)}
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
            <Area type="monotone" dataKey="total_tickets" stroke="#6366F1" fill="url(#gtotal)"
              strokeWidth={2} dot={false} name="Tickets" />
            <Area type="monotone" dataKey="rate" stroke="#EF4444" fill="none"
              strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="Esc. Rate" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Two-column: Team Insights + Scatter Plot */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Team Comparison */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Team Intelligence
            </h3>
          </div>
          {teamData ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
                  <p className="font-mono font-bold text-2xl" style={{ color: "var(--indigo)" }}>
                    {teamData.team_average}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>Team Avg</p>
                </div>
                <div className="text-center p-3 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
                  <p className="font-mono font-bold text-2xl" style={{ color: "var(--text-primary)" }}>
                    {teamData.company_average}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>Company Avg</p>
                </div>
                <div className="text-center p-3 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
                  <p
                    className="font-mono font-bold text-2xl"
                    style={{ color: teamData.difference >= 0 ? "var(--emerald)" : "var(--crimson)" }}
                  >
                    {teamData.difference >= 0 ? "+" : ""}{teamData.difference}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>Difference</p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {teamData.insights?.coaching_recommendations?.map((r: string, i: number) => (
                  <div key={i}
                    className="flex items-start gap-2 p-2.5 rounded-lg"
                    style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                    <Zap size={12} style={{ color: "var(--indigo)", flexShrink: 0, marginTop: 2 }} />
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{r}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
            </div>
          )}
        </div>

        {/* Agent Scatter Plot */}
        <div className="glass-card p-5">
          <h3 className="font-jakarta font-bold text-sm mb-2" style={{ color: "var(--text-primary)" }}>
            Agent Performance Matrix
          </h3>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
            Volume vs Quality — 4 quadrants
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart>
              <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" />
              <XAxis dataKey="x" name="Tickets" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} label={{ value: "Volume →", position: "insideBottomRight", fill: "#475569", fontSize: 10 }} />
              <YAxis dataKey="y" name="Score" domain={[40, 100]} tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                contentStyle={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  fontSize: 12,
                  color: "var(--text-primary)",
                }}
                formatter={(v: number | string, name: string) => [`${name === "Score" ? `${v}/100` : v}`, name]}
              />
              <ReferenceLine x={avgTickets} stroke="#6366F1" strokeDasharray="3 3" />
              <ReferenceLine y={avgScore} stroke="#6366F1" strokeDasharray="3 3" />
              <Scatter data={scatterData} name="Agents">
                {scatterData.map((entry, i) => {
                  const q = getQuadrant(entry.x, entry.y);
                  return <Cell key={i} fill={q.color} opacity={0.8} />;
                })}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-2 mt-2">
            {["⭐ Stars", "📈 Underutilized", "📚 Needs Coaching", "🚨 Priority Coaching"].map((q, i) => {
              const colors = ["#10B981", "#6366F1", "#F59E0B", "#EF4444"];
              return (
                <span key={i} className="text-xs flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: colors[i], display: "inline-block" }} />
                  {q}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Coaching Plans */}
      {(coachingPlans as unknown[]).length > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Award size={15} style={{ color: "var(--amber)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Coaching Plans
            </h3>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>— agents below target</span>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {(coachingPlans as { agent_id: string; agent_name: string; current_score: number; target_score: number; gap: number; recommended_focus: string }[]).map((plan, i) => (
              <div key={plan.agent_id}
                className="p-4 rounded-xl flex items-center gap-4"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
                  style={{ background: "var(--indigo)", color: "white", flexShrink: 0 }}>
                  {plan.agent_name?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{plan.agent_name}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Score: {plan.current_score} → Target: {plan.target_score} (+{plan.gap.toFixed(0)} pts needed)
                  </p>
                  <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-card)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(plan.current_score / plan.target_score) * 100}%`, background: "var(--indigo)" }} />
                  </div>
                </div>
                <span
                  className="text-xs px-2 py-1 rounded-lg flex-shrink-0"
                  style={{ background: "rgba(99,102,241,0.1)", color: "var(--indigo)", border: "1px solid rgba(99,102,241,0.2)" }}
                >
                  Focus: {plan.recommended_focus}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generate Report */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BarChart2 size={15} style={{ color: "var(--indigo)" }} />
            <h3 className="font-jakarta font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              Quality Reports
            </h3>
          </div>
          <div className="flex gap-2">
            <button
              className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
              onClick={() => generateWeekly.mutate()}
              disabled={generateWeekly.isPending}
            >
              {generateWeekly.isPending ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
              Generate Weekly Report
            </button>
          </div>
        </div>

        {reportGenerated && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--indigo)33" }}
          >
            <p className="text-xs font-bold mb-2" style={{ color: "var(--indigo)" }}>Report Generated ✓</p>
            {reportGenerated?.insights && (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {reportGenerated.insights}
              </p>
            )}
            {reportGenerated?.anomalies?.map((a, i) => (
              <div key={i} className="flex items-start gap-2 mt-2">
                <AlertCircle size={12} style={{ color: "var(--amber)", flexShrink: 0, marginTop: 2 }} />
                <p className="text-xs" style={{ color: "var(--amber)" }}>{a.description}</p>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
