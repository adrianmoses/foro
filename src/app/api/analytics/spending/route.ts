import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, accounts } from "@/db/schema";
import { eq, and, gte, lte, gt, desc, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const months = parseInt(searchParams.get("months") || "6");

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
    const startStr = startDate.toISOString().split("T")[0];

    const allTx = await db
      .select({
        date: transactions.date,
        amount: transactions.amount,
        currencyCode: transactions.currencyCode,
        merchantName: transactions.merchantName,
        name: transactions.name,
        plaidCategory: transactions.plaidCategory,
        customCategory: transactions.customCategory,
        pending: transactions.pending,
      })
      .from(transactions)
      .innerJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(and(gte(transactions.date, startStr), eq(transactions.pending, false)));

    // Month-over-month spending trends
    const monthlyTrends = new Map<
      string,
      { spending: number; income: number }
    >();

    for (let i = 0; i < months; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyTrends.set(key, { spending: 0, income: 0 });
    }

    for (const tx of allTx) {
      const month = tx.date.substring(0, 7);
      const entry = monthlyTrends.get(month);
      if (!entry) continue;
      if (tx.amount > 0) {
        entry.spending += tx.amount;
      } else {
        entry.income += Math.abs(tx.amount);
      }
    }

    const trends = Array.from(monthlyTrends.entries())
      .map(([month, data]) => ({
        month,
        label: formatMonthLabel(month),
        spending: round(data.spending),
        income: round(data.income),
        net: round(data.income - data.spending),
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Top categories (spending only, across the period)
    const categoryMap = new Map<string, number>();
    for (const tx of allTx) {
      if (tx.amount > 0) {
        const cat = tx.customCategory || tx.plaidCategory || "OTHER";
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + tx.amount);
      }
    }
    const topCategories = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount: round(amount) }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // Top merchants
    const merchantMap = new Map<string, { amount: number; count: number }>();
    for (const tx of allTx) {
      if (tx.amount > 0) {
        const name = tx.merchantName || tx.name;
        const entry = merchantMap.get(name) || { amount: 0, count: 0 };
        entry.amount += tx.amount;
        entry.count += 1;
        merchantMap.set(name, entry);
      }
    }
    const topMerchants = Array.from(merchantMap.entries())
      .map(([merchant, data]) => ({
        merchant,
        amount: round(data.amount),
        count: data.count,
        avgTransaction: round(data.amount / data.count),
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 15);

    // Category trends (per-month breakdown for top 5 categories)
    const top5Cats = topCategories.slice(0, 5).map((c) => c.category);
    const categoryTrends = new Map<string, Map<string, number>>();
    for (const cat of top5Cats) {
      categoryTrends.set(cat, new Map());
      for (const [month] of monthlyTrends) {
        categoryTrends.get(cat)!.set(month, 0);
      }
    }
    for (const tx of allTx) {
      if (tx.amount <= 0) continue;
      const cat = tx.customCategory || tx.plaidCategory || "OTHER";
      if (!top5Cats.includes(cat)) continue;
      const month = tx.date.substring(0, 7);
      const catMap = categoryTrends.get(cat);
      if (catMap?.has(month)) {
        catMap.set(month, (catMap.get(month) || 0) + tx.amount);
      }
    }

    const categoryTrendData = Array.from(monthlyTrends.keys())
      .sort()
      .map((month) => {
        const entry: Record<string, string | number> = {
          month,
          label: formatMonthLabel(month),
        };
        for (const cat of top5Cats) {
          entry[cat] = round(categoryTrends.get(cat)?.get(month) || 0);
        }
        return entry;
      });

    return NextResponse.json({
      trends,
      topCategories,
      topMerchants,
      categoryTrends: categoryTrendData,
      categoryKeys: top5Cats,
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}
