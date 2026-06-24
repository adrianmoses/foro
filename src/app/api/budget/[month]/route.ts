import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { budgetConfig, transactions, accounts } from "@/db/schema";
import { eq, and, gte, lte, gt } from "drizzle-orm";
import crypto from "crypto";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ month: string }> }
) {
  try {
    const { month } = await params;
    const startDate = `${month}-01`;
    const endDate = getLastDayOfMonth(month);

    const config = await db
      .select()
      .from(budgetConfig)
      .where(eq(budgetConfig.month, month))
      .limit(1);

    const monthTransactions = await db
      .select({
        amount: transactions.amount,
        currencyCode: transactions.currencyCode,
        plaidCategory: transactions.plaidCategory,
        customCategory: transactions.customCategory,
        pending: transactions.pending,
      })
      .from(transactions)
      .innerJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(
        and(
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      );

    const totalSpending = monthTransactions
      .filter((tx) => tx.amount > 0)
      .reduce((sum, tx) => sum + tx.amount, 0);

    const totalIncome = monthTransactions
      .filter((tx) => tx.amount < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const categoryBreakdown = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.amount > 0) {
        const cat = tx.customCategory || tx.plaidCategory || "OTHER";
        categoryBreakdown.set(cat, (categoryBreakdown.get(cat) || 0) + tx.amount);
      }
    }

    const budget = config[0] || null;
    const spendingBudget = budget
      ? budget.monthlyIncome - budget.savingsGoal
      : null;

    return NextResponse.json({
      month,
      budget,
      totalSpending: Math.round(totalSpending * 100) / 100,
      totalIncome: Math.round(totalIncome * 100) / 100,
      spendingBudget: spendingBudget
        ? Math.round(spendingBudget * 100) / 100
        : null,
      remaining: spendingBudget
        ? Math.round((spendingBudget - totalSpending) * 100) / 100
        : null,
      percentUsed: spendingBudget
        ? Math.round((totalSpending / spendingBudget) * 10000) / 100
        : null,
      daysInMonth: getDaysInMonth(month),
      dayOfMonth: getCurrentDayOfMonth(month),
      categories: Array.from(categoryBreakdown.entries())
        .map(([category, amount]) => ({
          category,
          amount: Math.round(amount * 100) / 100,
        }))
        .sort((a, b) => b.amount - a.amount),
    });
  } catch (error) {
    console.error("Error fetching budget:", error);
    return NextResponse.json(
      { error: "Failed to fetch budget" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ month: string }> }
) {
  try {
    const { month } = await params;
    const { monthlyIncome, savingsGoal } = await request.json();

    if (typeof monthlyIncome !== "number" || typeof savingsGoal !== "number") {
      return NextResponse.json(
        { error: "monthlyIncome and savingsGoal must be numbers" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(budgetConfig)
      .where(eq(budgetConfig.month, month))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(budgetConfig)
        .set({
          monthlyIncome,
          savingsGoal,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(budgetConfig.month, month));
    } else {
      await db.insert(budgetConfig).values({
        id: crypto.randomUUID(),
        month,
        monthlyIncome,
        savingsGoal,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating budget:", error);
    return NextResponse.json(
      { error: "Failed to update budget" },
      { status: 500 }
    );
  }
}

function getLastDayOfMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const lastDay = new Date(year, m, 0).getDate();
  return `${month}-${String(lastDay).padStart(2, "0")}`;
}

function getDaysInMonth(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m, 0).getDate();
}

function getCurrentDayOfMonth(month: string): number {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (currentMonth === month) return now.getDate();
  if (currentMonth > month) return getDaysInMonth(month);
  return 0;
}
