"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";

interface TrendEntry {
  month: string;
  label: string;
  spending: number;
  income: number;
  net: number;
}

interface TrendsChartProps {
  data: TrendEntry[];
}

export function TrendsChart({ data }: TrendsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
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
        <Legend />
        <ReferenceLine y={0} stroke="hsl(0, 0%, 70%)" />
        <Bar
          dataKey="income"
          name="Income"
          fill="hsl(160, 60%, 45%)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="spending"
          name="Spending"
          fill="hsl(350, 65%, 55%)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
