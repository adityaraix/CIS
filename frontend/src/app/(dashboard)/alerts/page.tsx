"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Bell, Clock, TrendingDown, AlertTriangle, CheckCircle,
  RefreshCw, Loader2, ChevronRight, Shield,
} from "lucide-react";
import { slaApi, alertsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { timeAgo, truncate } from "@/lib/utils";
import type { SLAAtRisk, ChurnRisk } from "@/types";

export default function AlertsPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"sla" | "churn">("sla");

  const { data: slaAlerts = [], isLoading: slaLoading, refetch: refetchSLA } = useQuery({
    queryKey: ["sla-at-risk"],
    queryFn: () => slaApi.atRisk().then((r) => r.data),
    refetchInterval: 60_000,
  });

  const { data: churnRisks = [], isLoading: churnLoading } = useQuery({
    queryKey: ["churn-high-risk"],
    queryFn: () => alertsApi.highRiskCustomers().then((r) => r.data),
  });

  const slaCheckAll = useMutation({
    mutationFn: () => slaApi.checkAll(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sla-at-risk"] }),
  });

  const acknowledgeChurn = useMutation({
    mutationFn: (alertId: string) => alertsApi.acknowledgeChurn(alertId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["churn-high-risk"] }),
  });

  const TABS = [
    { id: "sla" as const, label: "SLA Breaches", count: (slaAlerts as SLAAtRisk[]).length, icon: Clock, color: "var(--crimson)" },
    { id: "churn" as const, label: "Churn Risk", count: (churnRisks as ChurnRisk[]).length, icon: TrendingDown, color: "var(--amber)" },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Header stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(239,68,68,0.1)" }}>
            <AlertTriangle size={18} style={{ color: "var(--crimson)" }} />
          </div>
          <div>
            <p className="font-mono font-bold text-2xl" style={{ color: "var(--crimson)" }}>
              {(slaAlerts as SLAAtRisk[]).filter((a) => a.risk_level === "breached").length}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>SLA Breached</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(245,158,11,0.1)" }}>
            <Clock size={18} style={{ color: "var(--amber)" }} />
          </div>
          <div>
            <p className="font-mono font-bold text-2xl" style={{ color: "var(--amber)" }}>
              {(slaAlerts as SLAAtRisk[]).filter((a) => a.risk_level === "critical").length}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>SLA Critical</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(16,185,129,0.1)" }}>
            <TrendingDown size={18} style={{ color: "var(--emerald)" }} />
          </div>
          <div>
            <p className="font-mono font-bold text-2xl" style={{ color: "var(--emerald)" }}>
              {(churnRisks as ChurnRisk[]).length}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Churn Risks</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", width: "fit-content" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: activeTab === tab.id ? "var(--bg-elevated)" : "transparent",
              color: activeTab === tab.id ? tab.color : "var(--text-muted)",
              border: activeTab === tab.id ? "1px solid var(--border)" : "1px solid transparent",
            }}
          >
            <tab.icon size={14} />
            {tab.label}
            {tab.count > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-lg text-xs font-bold"
                style={{ background: `${tab.color}20`, color: tab.color }}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* SLA Alerts Tab */}
      {activeTab === "sla" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {(slaAlerts as SLAAtRisk[]).length} tickets at risk
            </p>
            <button
              className="btn-primary flex items-center gap-2 py-2 px-4 text-xs"
              onClick={() => slaCheckAll.mutate()}
              disabled={slaCheckAll.isPending}
            >
              {slaCheckAll.isPending ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              Scan All Tickets
            </button>
          </div>

          {slaLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
            </div>
          ) : (slaAlerts as SLAAtRisk[]).length === 0 ? (
            <div className="glass-card p-12 flex flex-col items-center gap-3">
              <CheckCircle size={40} style={{ color: "var(--emerald)" }} />
              <p className="font-semibold" style={{ color: "var(--text-primary)" }}>No SLA Alerts</p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>All tickets are within SLA boundaries</p>
            </div>
          ) : (
            (slaAlerts as SLAAtRisk[]).map((alert, i) => (
              <motion.div
                key={alert.alert_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card p-4 flex items-center gap-4"
                style={{
                  borderColor: alert.risk_level === "breached" ? "rgba(239,68,68,0.4)"
                              : alert.risk_level === "critical" ? "rgba(245,158,11,0.4)"
                              : "var(--border)",
                }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <RiskBadge level={alert.risk_level} pulse={alert.risk_level === "breached"} />
                    <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                      #{alert.ticket_number}
                    </span>
                    {alert.auto_escalated && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-lg"
                        style={{ background: "rgba(99,102,241,0.15)", color: "var(--indigo)" }}
                      >
                        Auto-Escalated
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    {truncate(alert.subject, 60)}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-mono font-bold text-lg" style={{ color: alert.risk_level === "breached" ? "var(--crimson)" : "var(--amber)" }}>
                    {alert.current_wait_hours.toFixed(1)}h
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>wait time</p>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Churn Risk Tab */}
      {activeTab === "churn" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {(churnRisks as ChurnRisk[]).length} high-risk customers
          </p>
          {churnLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-xl" />)}
            </div>
          ) : (churnRisks as ChurnRisk[]).map((risk, i) => (
            <motion.div
              key={risk.alert_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{ background: "var(--indigo)", color: "white" }}
                    >
                      {risk.customer_name?.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                        {risk.customer_name}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{risk.customer_email}</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <RiskBadge level={risk.risk_level} />
                  <p className="font-mono font-bold text-xl mt-1" style={{ color: risk.churn_risk_score > 0.7 ? "var(--crimson)" : "var(--amber)" }}>
                    {(risk.churn_risk_score * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>churn risk</p>
                </div>
              </div>

              {/* Risk factors */}
              <div className="flex flex-wrap gap-1.5">
                {risk.risk_factors?.slice(0, 3).map((f, fi) => (
                  <span
                    key={fi}
                    className="text-xs px-2.5 py-1 rounded-lg"
                    style={{ background: "rgba(245,158,11,0.1)", color: "var(--amber)", border: "1px solid rgba(245,158,11,0.2)" }}
                  >
                    {f}
                  </span>
                ))}
              </div>

              {/* Retention playbook preview */}
              {risk.retention_playbook && (
                <div
                  className="p-3 rounded-xl"
                  style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
                >
                  <p className="text-xs font-semibold mb-1" style={{ color: "var(--indigo)" }}>
                    Retention Playbook
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {truncate(risk.retention_playbook, 120)}
                  </p>
                </div>
              )}

              <button
                className="btn-ghost flex items-center gap-2 text-xs py-1.5 px-3 self-start"
                onClick={() => acknowledgeChurn.mutate(risk.alert_id)}
              >
                <CheckCircle size={12} /> Acknowledge
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
