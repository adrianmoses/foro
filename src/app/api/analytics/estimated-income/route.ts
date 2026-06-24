import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, accounts } from "@/db/schema";
import { eq, and, gte, lt } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const months = parseInt(searchParams.get("months") || "6");

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - months, 1);
    const endDate = new Date(now.getFullYear(), now.getMonth(), 1);
    const startStr = startDate.toISOString().split("T")[0];
    const endStr = endDate.toISOString().split("T")[0];

    // Fetch all income transactions (negative amounts in Plaid = money in)
    const incomeTx = await db
      .select({
        date: transactions.date,
        amount: transactions.amount,
        merchantName: transactions.merchantName,
        name: transactions.name,
        plaidCategory: transactions.plaidCategory,
      })
      .from(transactions)
      .innerJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(
        and(
          lt(transactions.amount, 0),
          eq(transactions.pending, false),
          gte(transactions.date, startStr),
          lt(transactions.date, endStr)
        )
      );

    // Group income by month
    const monthlyIncome = new Map<string, number>();
    const monthlyDetails = new Map<
      string,
      Array<{ source: string; amount: number }>
    >();

    for (let i = 0; i < months; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - months + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyIncome.set(key, 0);
      monthlyDetails.set(key, []);
    }

    for (const tx of incomeTx) {
      const month = tx.date.substring(0, 7);
      const absAmount = Math.abs(tx.amount);
      if (monthlyIncome.has(month)) {
        monthlyIncome.set(month, (monthlyIncome.get(month) || 0) + absAmount);
        monthlyDetails.get(month)!.push({
          source: tx.merchantName || tx.name,
          amount: absAmount,
        });
      }
    }

    const incomeValues = Array.from(monthlyIncome.values()).filter(
      (v) => v > 0
    );

    if (incomeValues.length === 0) {
      return NextResponse.json({
        estimatedMonthlyIncome: null,
        method: null,
        confidence: "none",
        monthsAnalyzed: months,
        monthsWithIncome: 0,
        breakdown: [],
      });
    }

    // Use median for robustness against outliers (refunds, bonuses)
    const sorted = [...incomeValues].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];

    const mean =
      incomeValues.reduce((a, b) => a + b, 0) / incomeValues.length;

    // Identify top recurring income sources
    const sourceMap = new Map<string, { total: number; months: Set<string> }>();
    for (const [month, details] of monthlyDetails) {
      for (const d of details) {
        const key = d.source.toLowerCase().trim();
        if (!sourceMap.has(key)) {
          sourceMap.set(key, { total: 0, months: new Set() });
        }
        const entry = sourceMap.get(key)!;
        entry.total += d.amount;
        entry.months.add(month);
      }
    }

    const topSources = Array.from(sourceMap.entries())
      .map(([source, data]) => ({
        source: source.replace(/\b\w/g, (c) => c.toUpperCase()),
        totalAmount: round(data.total),
        avgMonthly: round(data.total / months),
        monthsPresent: data.months.size,
        isRecurring: data.months.size >= Math.max(2, months * 0.5),
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 10);

    // Confidence: high if income appears in most months with low variance
    const variance =
      incomeValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) /
      incomeValues.length;
    const stdDev = Math.sqrt(variance);
    const cv = mean > 0 ? stdDev / mean : 1;

    let confidence: "high" | "medium" | "low";
    if (incomeValues.length >= 3 && cv < 0.15) {
      confidence = "high";
    } else if (incomeValues.length >= 2 && cv < 0.35) {
      confidence = "medium";
    } else {
      confidence = "low";
    }

    const monthBreakdown = Array.from(monthlyIncome.entries())
      .map(([month, total]) => ({ month, total: round(total) }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({
      estimatedMonthlyIncome: round(median),
      mean: round(mean),
      median: round(median),
      method: "median",
      confidence,
      monthsAnalyzed: months,
      monthsWithIncome: incomeValues.length,
      topSources,
      monthBreakdown,
    });
  } catch (error) {
    console.error("Error estimating income:", error);
    return NextResponse.json(
      { error: "Failed to estimate income" },
      { status: 500 }
    );
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
