import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, accounts } from "@/db/schema";
import { eq, and, gt, gte } from "drizzle-orm";

export async function GET() {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const startStr = sixMonthsAgo.toISOString().split("T")[0];

    const allTx = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        currencyCode: transactions.currencyCode,
        merchantName: transactions.merchantName,
        name: transactions.name,
        plaidCategory: transactions.plaidCategory,
        isRecurring: transactions.isRecurring,
        accountName: accounts.name,
      })
      .from(transactions)
      .innerJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(
        and(
          gt(transactions.amount, 0),
          eq(transactions.pending, false),
          gte(transactions.date, startStr)
        )
      );

    // Group by merchant+approximate amount to find recurring patterns
    const groups = new Map<
      string,
      Array<{ date: string; amount: number; id: string }>
    >();

    for (const tx of allTx) {
      const merchant = (tx.merchantName || tx.name).toLowerCase().trim();
      // Round amount to nearest integer for grouping (handles small price changes)
      const amountBucket = Math.round(tx.amount);
      const key = `${merchant}|${amountBucket}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push({ date: tx.date, amount: tx.amount, id: tx.id });
    }

    const recurring: Array<{
      merchant: string;
      amount: number;
      frequency: string;
      occurrences: number;
      lastDate: string;
      transactionIds: string[];
    }> = [];

    for (const [key, txs] of groups) {
      if (txs.length < 2) continue;

      txs.sort((a, b) => a.date.localeCompare(b.date));

      // Calculate average gap between transactions in days
      const gaps: number[] = [];
      for (let i = 1; i < txs.length; i++) {
        const prev = new Date(txs[i - 1].date).getTime();
        const curr = new Date(txs[i].date).getTime();
        gaps.push((curr - prev) / (1000 * 60 * 60 * 24));
      }

      const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const merchant = key.split("|")[0];
      const avgAmount = txs.reduce((s, t) => s + t.amount, 0) / txs.length;

      let frequency: string | null = null;
      if (avgGap >= 25 && avgGap <= 35) frequency = "Monthly";
      else if (avgGap >= 12 && avgGap <= 16) frequency = "Bi-weekly";
      else if (avgGap >= 5 && avgGap <= 9) frequency = "Weekly";
      else if (avgGap >= 85 && avgGap <= 95) frequency = "Quarterly";
      else if (avgGap >= 355 && avgGap <= 375) frequency = "Yearly";

      if (frequency && txs.length >= 2) {
        recurring.push({
          merchant: merchant.replace(/\b\w/g, (c) => c.toUpperCase()),
          amount: Math.round(avgAmount * 100) / 100,
          frequency,
          occurrences: txs.length,
          lastDate: txs[txs.length - 1].date,
          transactionIds: txs.map((t) => t.id),
        });
      }
    }

    recurring.sort((a, b) => b.amount - a.amount);

    const monthlyTotal = recurring
      .filter((r) => r.frequency === "Monthly")
      .reduce((sum, r) => sum + r.amount, 0);

    return NextResponse.json({
      recurring,
      monthlyTotal: Math.round(monthlyTotal * 100) / 100,
      count: recurring.length,
    });
  } catch (error) {
    console.error("Error detecting recurring transactions:", error);
    return NextResponse.json(
      { error: "Failed to detect recurring transactions" },
      { status: 500 }
    );
  }
}
