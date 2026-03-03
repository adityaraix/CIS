"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Search, Plus, Filter, RefreshCw, ChevronDown, ChevronUp,
  Bot, Shield, Smile, Zap, ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { ticketsApi } from "@/lib/api";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ScoreCircle } from "@/components/shared/ScoreCircle";
import {
  timeAgo, channelIcon, capitalize, truncate, priorityColor, getRiskColor,
} from "@/lib/utils";
import type { Ticket } from "@/types";

const STATUS_OPTIONS = ["", "open", "in_progress", "escalated", "resolved", "closed"];
const PRIORITY_OPTIONS = ["", "low", "medium", "high", "critical"];

export default function TicketsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["tickets", { status, priority, page }],
    queryFn: () =>
      ticketsApi.list({ status: status || undefined, priority: priority || undefined, page, page_size: 20 })
        .then((r) => r.data),
  });

  const tickets: Ticket[] = data?.items ?? [];
  const total: number = data?.total ?? 0;

  const filtered = search
    ? tickets.filter(
        (t) =>
          t.subject.toLowerCase().includes(search.toLowerCase()) ||
          t.ticket_number.toLowerCase().includes(search.toLowerCase())
      )
    : tickets;

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input
            className="nx-input pl-9"
            placeholder='Search tickets… e.g. "refund issue"'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status filter */}
        <select
          className="nx-input"
          style={{ width: "auto", paddingRight: 32 }}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.slice(1).map((s) => (
            <option key={s} value={s}>{capitalize(s)}</option>
          ))}
        </select>

        {/* Priority filter */}
        <select
          className="nx-input"
          style={{ width: "auto", paddingRight: 32 }}
          value={priority}
          onChange={(e) => { setPriority(e.target.value); setPage(1); }}
        >
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.slice(1).map((p) => (
            <option key={p} value={p}>{capitalize(p)}</option>
          ))}
        </select>

        <button onClick={() => refetch()} className="btn-ghost flex items-center gap-2 py-2.5 px-4">
          <RefreshCw size={13} />
        </button>

        <Link href="/tickets/new">
          <button className="btn-primary flex items-center gap-2 py-2.5 px-4 text-sm">
            <Plus size={14} /> New Ticket
          </button>
        </Link>
      </div>

      {/* Count */}
      <div className="flex items-center gap-2">
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Showing <span style={{ color: "var(--text-primary)" }}>{filtered.length}</span> of{" "}
          <span style={{ color: "var(--text-primary)" }}>{total}</span> tickets
        </p>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <table className="nx-table w-full">
          <thead>
            <tr>
              <th className="text-left">Ticket</th>
              <th className="text-left">Channel</th>
              <th className="text-left">Priority</th>
              <th className="text-left">Status</th>
              <th className="text-left">Escalation Risk</th>
              <th className="text-left">Created</th>
              <th className="text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}>
                        <div className="skeleton h-5 rounded-lg" style={{ width: j === 0 ? 200 : 80 }} />
                      </td>
                    ))}
                  </tr>
                ))
              : filtered.map((ticket) => (
                  <React.Fragment key={ticket.id}>
                    <motion.tr
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{ cursor: "pointer" }}
                      onClick={() => setExpanded(expanded === ticket.id ? null : ticket.id)}
                    >
                      <td>
                        <div>
                          <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                            {truncate(ticket.subject, 45)}
                          </p>
                          <p className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                            #{ticket.ticket_number}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className="text-lg">{channelIcon(ticket.channel)}</span>
                      </td>
                      <td>
                        <span
                          className="badge"
                          style={{ color: priorityColor(ticket.priority), borderColor: priorityColor(ticket.priority) + "40" }}
                        >
                          {ticket.priority}
                        </span>
                      </td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            color: ticket.status === "escalated" ? "var(--crimson)"
                                 : ticket.status === "resolved" ? "var(--emerald)"
                                 : "var(--text-secondary)",
                          }}
                        >
                          {capitalize(ticket.status)}
                        </span>
                      </td>
                      <td>
                        {ticket.escalation_risk !== undefined && ticket.escalation_risk !== null ? (
                          <div className="flex items-center gap-2">
                            <div
                              className="h-1.5 w-20 rounded-full overflow-hidden"
                              style={{ background: "var(--bg-elevated)" }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${ticket.escalation_risk * 100}%`,
                                  background: ticket.escalation_risk > 0.7 ? "var(--crimson)"
                                            : ticket.escalation_risk > 0.4 ? "var(--amber)"
                                            : "var(--emerald)",
                                }}
                              />
                            </div>
                            <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                              {(ticket.escalation_risk * 100).toFixed(0)}%
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>—</span>
                        )}
                      </td>
                      <td>
                        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {timeAgo(ticket.created_at)}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Link href={`/tickets/${ticket.id}`}>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center"
                              style={{ background: "var(--indigo-dim)", color: "var(--indigo)" }}
                            >
                              <ExternalLink size={12} />
                            </motion.button>
                          </Link>
                          <span style={{ color: "var(--text-muted)" }}>
                            {expanded === ticket.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </span>
                        </div>
                      </td>
                    </motion.tr>

                    {/* Expanded row */}
                    {expanded === ticket.id && (
                      <tr key={`${ticket.id}-expanded`}>
                        <td colSpan={7} style={{ padding: 0 }}>
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="p-4 grid grid-cols-3 gap-4"
                            style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)" }}
                          >
                            <div>
                              <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Description</p>
                              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{truncate(ticket.description, 150)}</p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Detected Intent</p>
                              <p className="text-sm" style={{ color: "var(--text-primary)" }}>{capitalize(ticket.detected_intent ?? "—")}</p>
                              {ticket.sla_deadline && (
                                <>
                                  <p className="text-xs font-semibold mt-2 mb-1" style={{ color: "var(--text-muted)" }}>SLA Deadline</p>
                                  <p className="text-sm" style={{ color: "var(--amber)" }}>{new Date(ticket.sla_deadline).toLocaleString()}</p>
                                </>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Link href={`/tickets/${ticket.id}`}>
                                <button className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5">
                                  <Zap size={12} /> Full Analysis
                                </button>
                              </Link>
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Page {page} of {Math.ceil(total / 20) || 1}
        </p>
        <div className="flex gap-2">
          <button
            className="btn-ghost py-1.5 px-3 text-xs"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            className="btn-ghost py-1.5 px-3 text-xs"
            disabled={filtered.length < 20}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
