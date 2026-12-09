"use client";

import type { TaskStatus } from "@/lib/types";

type CategoryRow = { category: string; units: number };

export function CategoryChart({
  rows,
  label,
  empty,
  caption,
}: {
  rows: CategoryRow[];
  label: (category: string) => string;
  empty: string;
  caption: string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-mist">{empty}</p>;
  }
  const max = Math.max(...rows.map((row) => row.units), 1);
  const rowHeight = 32;
  const width = 420;
  const labelWidth = 118;
  const chartWidth = 230;
  const height = rows.length * rowHeight;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" className="mt-3 w-full" aria-label={caption}>
      {rows.map((row, index) => {
        const bar = Math.max(4, (row.units / max) * chartWidth);
        const y = index * rowHeight;
        const name = label(row.category);
        return (
          <g key={row.category}>
            <text x="0" y={y + 18} fontSize="13" fill="#1a1814">
              {name}
            </text>
            <rect x={labelWidth} y={y + 8} width={bar} height="12" rx="4" fill="#1f4d3a" />
            <text x={labelWidth + bar + 8} y={y + 18} fontSize="12" fill="#6d675e">
              {row.units}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const STATUS_COLOR: Record<TaskStatus, string> = {
  pending: "#8d6b2f",
  in_progress: "#1f4d3a",
  done: "#cfc6b6",
};

export function StatusChart({
  counts,
  label,
}: {
  counts: Record<TaskStatus, number>;
  label: (status: TaskStatus) => string;
}) {
  const order: TaskStatus[] = ["pending", "in_progress", "done"];
  const total = order.reduce((sum, key) => sum + counts[key], 0);

  return (
    <div className="mt-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-sand" role="img">
        {order.map((key) => (
          <div
            key={key}
            style={{
              width: total === 0 ? "0%" : `${(counts[key] / total) * 100}%`,
              background: STATUS_COLOR[key],
            }}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {order.map((key) => (
          <li key={key} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[key] }} />
              {label(key)}
            </span>
            <span className="tabular-nums text-mist">{counts[key]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
