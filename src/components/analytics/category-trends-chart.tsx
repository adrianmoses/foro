"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface CategoryTrendsChartProps {
  data: Array<Record<string, string | number>>;
  categories: string[];
}

const COLORS = [
  "hsl(220, 70%, 55%)",
  "hsl(160, 60%, 45%)",
  "hsl(35, 85%, 55%)",
  "hsl(350, 65%, 55%)",
  "hsl(270, 55%, 55%)",
];

function formatCategory(category: string): string {
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CategoryTrendsChart({
  data,
  categories,
}: CategoryTrendsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={(v) => `€${v}`} tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("en-EU", {
              style: "currency",
              currency: "EUR",
            }).format(Number(value))
          }
        />
        <Legend formatter={(value) => formatCategory(value)} />
        {categories.map((cat, i) => (
          <Area
            key={cat}
            type="monotone"
            dataKey={cat}
            name={cat}
            stroke={COLORS[i % COLORS.length]}
            fill={COLORS[i % COLORS.length]}
            fillOpacity={0.15}
            strokeWidth={2}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
