"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface SpendingByCategory {
  category: string;
  amount: number;
}

interface SpendingChartProps {
  data: SpendingByCategory[];
}

const COLORS = [
  "hsl(220, 70%, 55%)",
  "hsl(160, 60%, 45%)",
  "hsl(35, 85%, 55%)",
  "hsl(350, 65%, 55%)",
  "hsl(270, 55%, 55%)",
  "hsl(190, 70%, 45%)",
  "hsl(45, 80%, 50%)",
  "hsl(310, 50%, 50%)",
];

function formatCategory(category: string): string {
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function SpendingChart({ data }: SpendingChartProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No spending data yet.
      </div>
    );
  }

  const chartData = data
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8)
    .map((d) => ({
      ...d,
      category: formatCategory(d.category),
    }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={(v) => `€${v}`}
        />
        <YAxis
          type="category"
          dataKey="category"
          width={120}
          tick={{ fontSize: 12 }}
        />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("en-EU", {
              style: "currency",
              currency: "EUR",
            }).format(Number(value))
          }
        />
        <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
          {chartData.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
