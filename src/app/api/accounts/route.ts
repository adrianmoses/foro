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
        officialName: accounts.officialName,
        type: accounts.type,
        subtype: accounts.subtype,
        currentBalance: accounts.currentBalance,
        availableBalance: accounts.availableBalance,
        currencyCode: accounts.currencyCode,
        institutionId: accounts.institutionId,
        institutionName: institutions.name,
        institutionStatus: institutions.status,
      })
      .from(accounts)
      .innerJoin(institutions, eq(accounts.institutionId, institutions.id));

    return NextResponse.json(allAccounts);
  } catch (error) {
    console.error("Error fetching accounts:", error);
    return NextResponse.json(
      { error: "Failed to fetch accounts" },
      { status: 500 }
    );
  }
}
