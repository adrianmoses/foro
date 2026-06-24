import { NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { decrypt } from "@/lib/encryption";
import { db } from "@/db";
import {
  institutions,
  accounts,
  transactions as txTable,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import type { Transaction, RemovedTransaction } from "plaid";

export async function POST() {
  try {
    const allInstitutions = await db.select().from(institutions);
    const results: Array<{
      institution: string;
      added: number;
      modified: number;
      removed: number;
    }> = [];

    for (const inst of allInstitutions) {
      if (inst.status === "error") continue;

      const accessToken = decrypt(inst.plaidAccessToken);
      let cursor = inst.transactionsCursor || undefined;
      let added: Transaction[] = [];
      let modified: Transaction[] = [];
      let removed: RemovedTransaction[] = [];
      let hasMore = true;

      while (hasMore) {
        const response = await plaidClient.transactionsSync({
          access_token: accessToken,
          cursor,
        });

        added = added.concat(response.data.added);
        modified = modified.concat(response.data.modified);
        removed = removed.concat(response.data.removed);
        hasMore = response.data.has_more;
        cursor = response.data.next_cursor;
      }

      const institutionAccounts = await db
        .select()
        .from(accounts)
        .where(eq(accounts.institutionId, inst.id));

      const accountMap = new Map(
        institutionAccounts.map((a) => [a.plaidAccountId, a])
      );

      for (const tx of added) {
        const account = accountMap.get(tx.account_id);
        if (!account) continue;

        await db
          .insert(txTable)
          .values({
            id: crypto.randomUUID(),
            accountId: account.id,
            plaidTransactionId: tx.transaction_id,
            date: tx.date,
            amount: tx.amount,
            currencyCode: tx.iso_currency_code || account.currencyCode,
            merchantName: tx.merchant_name || null,
            name: tx.name,
            plaidCategory: tx.personal_finance_category?.primary || null,
            plaidCategoryId:
              tx.personal_finance_category?.detailed || null,
            isRecurring: false,
            pending: tx.pending,
          })
          .onConflictDoNothing({ target: txTable.plaidTransactionId });
      }

      for (const tx of modified) {
        const account = accountMap.get(tx.account_id);
        if (!account) continue;

        await db
          .update(txTable)
          .set({
            date: tx.date,
            amount: tx.amount,
            merchantName: tx.merchant_name || null,
            name: tx.name,
            plaidCategory: tx.personal_finance_category?.primary || null,
            plaidCategoryId:
              tx.personal_finance_category?.detailed || null,
            pending: tx.pending,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(txTable.plaidTransactionId, tx.transaction_id));
      }

      for (const tx of removed) {
        if (tx.transaction_id) {
          await db
            .delete(txTable)
            .where(eq(txTable.plaidTransactionId, tx.transaction_id));
        }
      }

      await db
        .update(institutions)
        .set({
          transactionsCursor: cursor,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(institutions.id, inst.id));

      results.push({
        institution: inst.name,
        added: added.length,
        modified: modified.length,
        removed: removed.length,
      });
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("Error syncing transactions:", error);
    return NextResponse.json(
      { error: "Failed to sync transactions" },
      { status: 500 }
    );
  }
}
