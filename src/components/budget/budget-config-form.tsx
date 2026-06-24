"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface IncomeEstimate {
  estimatedMonthlyIncome: number | null;
  confidence: "high" | "medium" | "low" | "none";
  monthsAnalyzed: number;
  monthsWithIncome: number;
  topSources?: Array<{
    source: string;
    avgMonthly: number;
    isRecurring: boolean;
  }>;
}

interface BudgetConfigFormProps {
  month: string;
  initialIncome?: number;
  initialSavingsGoal?: number;
  onSave: () => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency: "EUR",
  }).format(n);

export function BudgetConfigForm({
  month,
  initialIncome,
  initialSavingsGoal,
  onSave,
}: BudgetConfigFormProps) {
  const [income, setIncome] = useState(initialIncome?.toString() || "");
  const [savingsGoal, setSavingsGoal] = useState(
    initialSavingsGoal?.toString() || ""
  );
  const [saving, setSaving] = useState(false);
  const [estimate, setEstimate] = useState<IncomeEstimate | null>(null);

  useEffect(() => {
    setIncome(initialIncome?.toString() || "");
    setSavingsGoal(initialSavingsGoal?.toString() || "");
  }, [initialIncome, initialSavingsGoal]);

  useEffect(() => {
    fetch("/api/analytics/estimated-income?months=6")
      .then((r) => r.json())
      .then(setEstimate)
      .catch(console.error);
  }, []);

  const incomeNum = parseFloat(income) || 0;
  const savingsNum = parseFloat(savingsGoal) || 0;
  const spendingBudget = Math.max(0, incomeNum - savingsNum);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`/api/budget/${month}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome: incomeNum,
          savingsGoal: savingsNum,
        }),
      });
      onSave();
    } catch (error) {
      console.error("Error saving budget:", error);
    } finally {
      setSaving(false);
    }
  };

  const applyEstimate = () => {
    if (estimate?.estimatedMonthlyIncome) {
      setIncome(estimate.estimatedMonthlyIncome.toString());
    }
  };

  const showEstimate =
    estimate?.estimatedMonthlyIncome && estimate.confidence !== "none";

  const confidenceLabel: Record<string, { text: string; className: string }> = {
    high: { text: "High confidence", className: "text-green-600" },
    medium: { text: "Medium confidence", className: "text-orange-500" },
    low: { text: "Low confidence", className: "text-muted-foreground" },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Budget Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {showEstimate && !initialIncome && (
          <div className="rounded-md border bg-muted/30 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <span className="text-muted-foreground">
                  Estimated monthly income:{" "}
                </span>
                <span className="font-mono font-medium">
                  {fmt(estimate!.estimatedMonthlyIncome!)}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={applyEstimate}>
                Use estimate
              </Button>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span
                className={
                  confidenceLabel[estimate!.confidence]?.className ||
                  "text-muted-foreground"
                }
              >
                {confidenceLabel[estimate!.confidence]?.text}
              </span>
              <span className="text-muted-foreground">
                Based on {estimate!.monthsWithIncome} of{" "}
                {estimate!.monthsAnalyzed} months (median)
              </span>
            </div>
            {estimate!.topSources &&
              estimate!.topSources.filter((s) => s.isRecurring).length > 0 && (
                <div className="text-xs text-muted-foreground">
                  Recurring sources:{" "}
                  {estimate!
                    .topSources!.filter((s) => s.isRecurring)
                    .map((s) => `${s.source} (${fmt(s.avgMonthly)}/mo)`)
                    .join(", ")}
                </div>
              )}
          </div>
        )}

        {showEstimate && initialIncome && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>
              Estimated income from transactions:{" "}
              <span className="font-mono">
                {fmt(estimate!.estimatedMonthlyIncome!)}
              </span>
            </span>
            {Math.abs(initialIncome - estimate!.estimatedMonthlyIncome!) >
              initialIncome * 0.1 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={applyEstimate}
              >
                Update to estimate
              </Button>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label className="text-xs text-muted-foreground">
              Monthly Income
            </Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                &euro;
              </span>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="pl-7"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              Savings Goal
            </Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                &euro;
              </span>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="pl-7"
                value={savingsGoal}
                onChange={(e) => setSavingsGoal(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              Spending Budget
            </Label>
            <div className="mt-1 h-9 flex items-center px-3 rounded-md border bg-muted/50 font-mono text-sm">
              &euro;{spendingBudget.toFixed(2)}
            </div>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving || incomeNum <= 0}
        >
          {saving ? "Saving..." : "Save Budget"}
        </Button>
      </CardContent>
    </Card>
  );
}
