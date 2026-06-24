"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BudgetConfigFormProps {
  month: string;
  initialIncome?: number;
  initialSavingsGoal?: number;
  onSave: () => void;
}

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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Budget Configuration</CardTitle>
      </CardHeader>
      <CardContent>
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
          className="mt-4"
          onClick={handleSave}
          disabled={saving || incomeNum <= 0}
        >
          {saving ? "Saving..." : "Save Budget"}
        </Button>
      </CardContent>
    </Card>
  );
}
