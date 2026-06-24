"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface BudgetProgressProps {
  totalSpending: number;
  spendingBudget: number | null;
  remaining: number | null;
  percentUsed: number | null;
  daysInMonth: number;
  dayOfMonth: number;
  totalIncome: number;
}

export function BudgetProgress({
  totalSpending,
  spendingBudget,
  remaining,
  percentUsed,
  daysInMonth,
  dayOfMonth,
  totalIncome,
}: BudgetProgressProps) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-EU", {
      style: "currency",
      currency: "EUR",
    }).format(n);

  const percentTime =
    daysInMonth > 0 ? Math.round((dayOfMonth / daysInMonth) * 100) : 0;

  const isOverBudget = remaining !== null && remaining < 0;
  const onTrack =
    percentUsed !== null && percentTime > 0
      ? percentUsed <= percentTime * 1.1
      : true;

  if (spendingBudget === null) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Set a budget above to track your spending progress.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Budget Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>
                {fmt(totalSpending)} of {fmt(spendingBudget)}
              </span>
              <span
                className={
                  isOverBudget
                    ? "text-destructive font-medium"
                    : onTrack
                      ? "text-green-600"
                      : "text-orange-500"
                }
              >
                {percentUsed?.toFixed(0)}%
              </span>
            </div>
            <Progress
              value={Math.min(percentUsed || 0, 100)}
              className="h-3"
            />
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Time elapsed</span>
            <span>
              Day {dayOfMonth} of {daysInMonth} ({percentTime}%)
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Remaining</span>
            <span
              className={`font-mono font-medium ${isOverBudget ? "text-destructive" : "text-green-600"}`}
            >
              {fmt(remaining!)}
            </span>
          </div>

          {!isOverBudget && dayOfMonth > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Daily allowance</span>
              <span className="font-mono">
                {fmt(remaining! / (daysInMonth - dayOfMonth || 1))}/day
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Month Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Income (detected)</span>
            <span className="font-mono text-green-600">{fmt(totalIncome)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Spending</span>
            <span className="font-mono text-destructive">
              {fmt(totalSpending)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Savings goal</span>
            <span className="font-mono">
              {fmt(spendingBudget ? spendingBudget - (remaining || 0) - totalSpending + (remaining || 0) : 0)}
            </span>
          </div>
          <div className="border-t pt-3 flex justify-between text-sm font-medium">
            <span>Net</span>
            <span
              className={`font-mono ${totalIncome - totalSpending >= 0 ? "text-green-600" : "text-destructive"}`}
            >
              {fmt(totalIncome - totalSpending)}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
