"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlaidLinkButton } from "@/components/plaid/plaid-link-button";

interface Account {
  id: string;
  name: string;
  officialName: string | null;
  type: string;
  subtype: string | null;
  currentBalance: number | null;
  availableBalance: number | null;
  currencyCode: string;
  institutionName: string;
  institutionStatus: string;
}

function formatBalance(balance: number | null, currency: string): string {
  if (balance === null) return "—";
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency,
  }).format(balance);
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/accounts");
      const data = await res.json();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching accounts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const grouped = accounts.reduce(
    (acc, account) => {
      const key = account.institutionName;
      if (!acc[key]) acc[key] = [];
      acc[key].push(account);
      return acc;
    },
    {} as Record<string, Account[]>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Accounts</h1>
        <PlaidLinkButton onSuccess={fetchAccounts} />
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading...
        </div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              No accounts connected yet. Click &ldquo;Connect Bank
              Account&rdquo; to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([institutionName, accts]) => (
          <Card key={institutionName}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{institutionName}</CardTitle>
                {accts[0].institutionStatus === "requires_reauth" && (
                  <Badge variant="destructive">Re-authentication required</Badge>
                )}
                {accts[0].institutionStatus === "healthy" && (
                  <Badge variant="secondary">Connected</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {accts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between py-3 border-b last:border-0"
                  >
                    <div>
                      <div className="font-medium">{account.name}</div>
                      {account.officialName && (
                        <div className="text-sm text-muted-foreground">
                          {account.officialName}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground capitalize mt-1">
                        {account.type}
                        {account.subtype && ` · ${account.subtype}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-medium">
                        {formatBalance(
                          account.currentBalance,
                          account.currencyCode
                        )}
                      </div>
                      {account.availableBalance !== null &&
                        account.availableBalance !== account.currentBalance && (
                          <div className="text-xs text-muted-foreground font-mono">
                            Available:{" "}
                            {formatBalance(
                              account.availableBalance,
                              account.currencyCode
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
