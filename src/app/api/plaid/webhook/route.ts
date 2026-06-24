import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { institutions } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { webhook_type, webhook_code, item_id } = body;

    console.log(`Plaid webhook: ${webhook_type}/${webhook_code} for ${item_id}`);

    if (webhook_type === "TRANSACTIONS") {
      if (
        webhook_code === "SYNC_UPDATES_AVAILABLE" ||
        webhook_code === "INITIAL_UPDATE" ||
        webhook_code === "HISTORICAL_UPDATE"
      ) {
        // Trigger a sync — in production you'd use a queue
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        await fetch(`${baseUrl}/api/plaid/sync`, { method: "POST" });
      }
    }

    if (webhook_type === "ITEM") {
      if (webhook_code === "PENDING_EXPIRATION") {
        await db
          .update(institutions)
          .set({
            status: "requires_reauth",
            updatedAt: new Date().toISOString(),
          })
          .where(eq(institutions.plaidItemId, item_id));
      }

      if (webhook_code === "ERROR") {
        await db
          .update(institutions)
          .set({
            status: "error",
            updatedAt: new Date().toISOString(),
          })
          .where(eq(institutions.plaidItemId, item_id));
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
