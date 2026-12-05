"use client";

import {
  Bar,
  BarChart as RBarChart,
  Cell,
  Line,
  LineChart as RLineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import type { CSSProperties } from "react";
import { cn } from "@/lib/format";

export type Datum = { label: string; value: number };
export type Slice = { name: string; value: number; tone?: string };

const AXIS = { stroke: "var(--muted)", fontSize: 11, fontFamily: "var(--font-mono)" };

function chartTooltipStyle(): CSSProperties {
  return {
    background: "var(--card)",
    border: "1px solid var(--hair)",
    borderRadius: 6,
    fontSize: 12,
    color: "var(--fg)",
    fontFamily: "var(--font-sans)",
    boxShadow: "0 8px 24px -16px rgba(0,0,0,.4)",
  };
}

export function Bars({
  data,
  height = 170,
  color = "var(--accent)",
  format = (v: number) => String(v),
  className,
}: {
  data: Datum[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
  className?: string;
}) {
  return (
    <div style={{ height }} className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <RBarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="var(--hair)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={AXIS}
            tickLine={false}
            axisLine={{ stroke: "var(--hair)" }}
            interval="preserveStartEnd"
            minTickGap={14}
          />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "color-mix(in srgb, var(--wash) 55%, transparent)" }}
            contentStyle={chartTooltipStyle()}
            formatter={(v) => format(Number(v))}
          />
          <Bar dataKey="value" fill={color} radius={[2, 2, 0, 0]} maxBarSize={26} />
        </RBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendLine({
  data,
  height = 170,
  color = "var(--accent)",
  format = (v: number) => String(v),
}: {
  data: Datum[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RLineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="var(--hair)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={AXIS}
            tickLine={false}
            axisLine={{ stroke: "var(--hair)" }}
            minTickGap={18}
          />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={chartTooltipStyle()}
            formatter={(v) => format(Number(v))}
            cursor={{ stroke: "var(--hair)" }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 2, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
          />
        </RLineChart>
      </ResponsiveContainer>
    </div>
  );
}

const SLICE_COLORS = ["var(--accent)", "#c2410c", "#15803d", "#9b98a9", "#b45309", "#0369a1"];

export function Donut({
  data,
  height = 180,
  format = (v: number) => String(v),
}: {
  data: Slice[];
  height?: number;
  format?: (v: number) => string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div style={{ height }} className="relative w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="92%"
            paddingAngle={2}
            stroke="var(--card)"
          >
            {data.map((d, i) => (
              <Cell key={d.name} fill={d.tone ?? SLICE_COLORS[i % SLICE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={chartTooltipStyle()} formatter={(v) => format(Number(v))} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-xl font-medium">{total}</span>
        <span className="micro text-muted">total</span>
      </div>
    </div>
  );
}

export function Legend({ items }: { items: Array<{ name: string; value: string; color: string }> }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-2 text-xs">
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-sm"
            style={{ background: i.color }}
          />
          <span className="truncate text-muted">{i.name}</span>
          <span className="num ml-auto text-fg">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProgressBar({
  value,
  tone = "var(--accent)",
}: {
  value: number;
  tone?: string;
}) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted)_16%,transparent)]">
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: tone }}
      />
    </div>
  );
}
