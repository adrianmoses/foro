"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BudgetConfigForm } from "@/components/budget/budget-config-form";
import { BudgetProgress } from "@/components/budget/budget-progress";
import { SpendingChart } from "@/components/dashboard/spending-chart";

interface BudgetData {
  month: string;
  budget: {
    monthlyIncome: number;
    savingsGoal: number;
  } | null;
  totalSpending: number;
  totalIncome: number;
  spendingBudget: number | null;
  remaining: number | null;
  percentUsed: number | null;
  daysInMonth: number;
  dayOfMonth: number;
  categories: Array<{ category: string; amount: number }>;
}

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1 + delta);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function BudgetPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [data, setData] = useState<BudgetData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchBudget = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/budget/${month}`);
      const budgetData = await res.json();
      setData(budgetData);
    } catch (error) {
      console.error("Error fetching budget:", error);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchBudget();
  }, [fetchBudget]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Budget</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            &larr;
          </Button>
          <span className="text-sm font-medium w-40 text-center">
            {formatMonth(month)}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            disabled={month >= getCurrentMonth()}
          >
            &rarr;
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading...
        </div>
      ) : data ? (
        <>
          <BudgetConfigForm
            month={month}
            initialIncome={data.budget?.monthlyIncome}
            initialSavingsGoal={data.budget?.savingsGoal}
            onSave={fetchBudget}
          />

          <BudgetProgress
            totalSpending={data.totalSpending}
            spendingBudget={data.spendingBudget}
            remaining={data.remaining}
            percentUsed={data.percentUsed}
            daysInMonth={data.daysInMonth}
            dayOfMonth={data.dayOfMonth}
            totalIncome={data.totalIncome}
          />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Spending by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SpendingChart data={data.categories} />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
