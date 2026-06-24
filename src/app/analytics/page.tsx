"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendsChart } from "@/components/analytics/trends-chart";
import { CategoryTrendsChart } from "@/components/analytics/category-trends-chart";
import { NetWorthCard } from "@/components/analytics/net-worth-card";

interface SpendingData {
  trends: Array<{
    month: string;
    label: string;
    spending: number;
    income: number;
    net: number;
  }>;
  topCategories: Array<{ category: string; amount: number }>;
  topMerchants: Array<{
    merchant: string;
    amount: number;
    count: number;
    avgTransaction: number;
  }>;
  categoryTrends: Array<Record<string, string | number>>;
  categoryKeys: string[];
}

interface RecurringData {
  recurring: Array<{
    merchant: string;
    amount: number;
    frequency: string;
    occurrences: number;
    lastDate: string;
  }>;
  monthlyTotal: number;
  count: number;
}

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

function formatCategory(category: string): string {
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AnalyticsPage() {
  const [spending, setSpending] = useState<SpendingData | null>(null);
  const [recurring, setRecurring] = useState<RecurringData | null>(null);
  const [netWorth, setNetWorth] = useState<NetWorthData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/analytics/spending?months=6").then((r) => r.json()),
      fetch("/api/analytics/recurring").then((r) => r.json()),
      fetch("/api/analytics/net-worth").then((r) => r.json()),
    ])
      .then(([s, r, n]) => {
        setSpending(s);
        setRecurring(r);
        setNetWorth(n);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="text-center py-12 text-muted-foreground">Loading...</div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Analytics</h1>

      {/* Net Worth */}
      {netWorth && <NetWorthCard data={netWorth} />}

      {/* Monthly Trends */}
      {spending && spending.trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Monthly Spending vs Income
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TrendsChart data={spending.trends} />
          </CardContent>
        </Card>
      )}

      {/* Category Trends */}
      {spending &&
        spending.categoryTrends.length > 0 &&
        spending.categoryKeys.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Top Categories Over Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryTrendsChart
                data={spending.categoryTrends}
                categories={spending.categoryKeys}
              />
            </CardContent>
          </Card>
        )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Categories */}
        {spending && spending.topCategories.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Top Spending Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {spending.topCategories.map((cat, i) => {
                  const max = spending.topCategories[0].amount;
                  const pct = (cat.amount / max) * 100;
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{formatCategory(cat.category)}</span>
                        <span className="font-mono">{fmt(cat.amount)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary/70"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Merchants */}
        {spending && spending.topMerchants.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Merchants</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Merchant</TableHead>
                    <TableHead className="text-right">Txns</TableHead>
                    <TableHead className="text-right">Avg</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {spending.topMerchants.map((m) => (
                    <TableRow key={m.merchant}>
                      <TableCell className="font-medium">
                        {m.merchant}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {m.count}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {fmt(m.avgTransaction)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {fmt(m.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recurring Transactions */}
      {recurring && recurring.recurring.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Recurring Transactions
              </CardTitle>
              <div className="text-sm text-muted-foreground">
                Est. monthly:{" "}
                <span className="font-mono font-medium text-foreground">
                  {fmt(recurring.monthlyTotal)}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Occurrences</TableHead>
                  <TableHead>Last Charged</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recurring.recurring.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{r.merchant}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{r.frequency}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {fmt(r.amount)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {r.occurrences}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(r.lastDate).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!spending?.trends.length &&
        !recurring?.recurring.length && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Not enough transaction data for analytics yet. Sync your accounts
              and check back.
            </CardContent>
          </Card>
        )}
    </div>
  );
}
