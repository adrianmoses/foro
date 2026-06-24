import { NextResponse } from "next/server";
import { db } from "@/db";
import { accounts, institutions } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const allAccounts = await db
      .select({
        id: accounts.id,
        name: accounts.name,
        type: accounts.type,
        currentBalance: accounts.currentBalance,
        currencyCode: accounts.currencyCode,
        institutionName: institutions.name,
      })
      .from(accounts)
      .innerJoin(institutions, eq(accounts.institutionId, institutions.id));

    let totalAssets = 0;
    let totalLiabilities = 0;
    const breakdown: Array<{
      name: string;
      institution: string;
      type: string;
      balance: number;
      currencyCode: string;
    }> = [];

    for (const account of allAccounts) {
      const balance = account.currentBalance || 0;
      breakdown.push({
        name: account.name,
        institution: account.institutionName,
        type: account.type,
        balance,
        currencyCode: account.currencyCode,
      });

      // Credit accounts: balance is what you owe (liability)
      if (account.type === "credit") {
        totalLiabilities += Math.abs(balance);
      } else {
        totalAssets += balance;
      }
    }

    return NextResponse.json({
      netWorth: Math.round((totalAssets - totalLiabilities) * 100) / 100,
      totalAssets: Math.round(totalAssets * 100) / 100,
      totalLiabilities: Math.round(totalLiabilities * 100) / 100,
      breakdown,
    });
  } catch (error) {
    console.error("Error fetching net worth:", error);
    return NextResponse.json(
      { error: "Failed to fetch net worth" },
      { status: 500 }
    );
  }
}
