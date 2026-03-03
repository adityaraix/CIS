"use client";

import { motion, useMotionValue, animate } from "framer-motion";
import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: number | string;
  suffix?: string;
  icon: LucideIcon;
  color?: string;
  trend?: number; // positive = up, negative = down
  isPercent?: boolean;
}

export function StatCard({ label, value, suffix, icon: Icon, color = "#6366F1", trend, isPercent }: Props) {
  const isNumeric = typeof value === "number";
  const motionVal = useMotionValue(0);
  const displayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isNumeric) return;
    const ctrl = animate(motionVal, value as number, {
      duration: 1.5,
      ease: [0.4, 0, 0.2, 1],
      onUpdate: (v) => {
        if (displayRef.current) {
          displayRef.current.textContent = isPercent
            ? (v * 100).toFixed(1) + "%"
            : Math.round(v).toLocaleString();
        }
      },
    });
    return ctrl.stop;
  }, [value, isNumeric, isPercent, motionVal]);

  const trendUp = trend !== undefined && trend >= 0;
  const trendColor = trendUp ? "#10B981" : "#EF4444";

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="glass-card glass-card-hover p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          {label}
        </p>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `${color}18`, border: `1px solid ${color}33` }}
        >
          <Icon size={16} style={{ color }} />
        </div>
      </div>

      <div className="flex items-end gap-2">
        <span
          className="font-jakarta font-bold text-3xl"
          style={{ color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}
          ref={displayRef}
        >
          {isNumeric
            ? isPercent
              ? ((value as number) * 100).toFixed(1) + "%"
              : Math.round(value as number).toLocaleString()
            : value}
        </span>
        {suffix && (
          <span className="text-sm mb-0.5" style={{ color: "var(--text-muted)" }}>{suffix}</span>
        )}
      </div>

      {trend !== undefined && (
        <div className="flex items-center gap-1">
          <span
            className="text-xs font-semibold"
            style={{ color: trendColor }}
          >
            {trendUp ? "▲" : "▼"} {Math.abs(trend).toFixed(1)}%
          </span>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>vs last period</span>
        </div>
      )}

      {/* Bottom glow line */}
      <div
        className="h-px w-full"
        style={{
          background: `linear-gradient(90deg, ${color}60, transparent)`,
        }}
      />
    </motion.div>
  );
}
