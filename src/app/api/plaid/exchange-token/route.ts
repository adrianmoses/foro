import { NextRequest, NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { encrypt } from "@/lib/encryption";
import { db } from "@/db";
import { institutions, accounts } from "@/db/schema";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { public_token, metadata } = await request.json();

    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token,
    });

    const accessToken = exchangeResponse.data.access_token;
    const itemId = exchangeResponse.data.item_id;
    const encryptedToken = encrypt(accessToken);

    const institutionName =
      metadata?.institution?.name || "Unknown Institution";
    const institutionId = crypto.randomUUID();

    await db.insert(institutions).values({
      id: institutionId,
      plaidItemId: itemId,
      name: institutionName,
      plaidAccessToken: encryptedToken,
      status: "healthy",
    });

    const accountsResponse = await plaidClient.accountsGet({
      access_token: accessToken,
    });

    for (const account of accountsResponse.data.accounts) {
      const accountType = account.type as string;
      if (!["depository", "credit"].includes(accountType)) continue;

      const mappedType =
        accountType === "credit"
          ? "credit"
          : account.subtype === "savings"
            ? "savings"
            : "checking";

      await db.insert(accounts).values({
        id: crypto.randomUUID(),
        institutionId,
        plaidAccountId: account.account_id,
        name: account.name,
        officialName: account.official_name || null,
        type: mappedType,
        subtype: account.subtype || null,
        currentBalance: account.balances.current,
        availableBalance: account.balances.available,
        currencyCode: account.balances.iso_currency_code || "EUR",
      });
    }

    return NextResponse.json({ success: true, institutionId });
  } catch (error) {
    console.error("Error exchanging token:", error);
    return NextResponse.json(
      { error: "Failed to exchange token" },
      { status: 500 }
    );
  }
}
