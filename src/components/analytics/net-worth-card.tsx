"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface NetWorthData {
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  breakdown: Array<{
    name: string;
    institution: string;
    type: string;
    balance: number;
    currencyCode: string;
  }>;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency: "EUR",
  }).format(n);

export function NetWorthCard({ data }: { data: NetWorthData }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground font-normal">
            Net Worth
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-semibold font-mono ${
              data.netWorth >= 0 ? "text-green-600" : "text-destructive"
            }`}
          >
            {fmt(data.netWorth)}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground font-normal">
            Total Assets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono">
            {fmt(data.totalAssets)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {data.breakdown.filter((a) => a.type !== "credit").length} accounts
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground font-normal">
            Total Liabilities
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono text-destructive">
            {fmt(data.totalLiabilities)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {data.breakdown.filter((a) => a.type === "credit").length} credit
            cards
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
