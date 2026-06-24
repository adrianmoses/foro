"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Account {
  id: string;
  name: string;
  officialName: string | null;
  type: string;
  currentBalance: number | null;
  currencyCode: string;
  institutionName: string;
  institutionStatus: string;
}

interface AccountsOverviewProps {
  accounts: Account[];
}

function formatBalance(balance: number | null, currency: string): string {
  if (balance === null) return "—";
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency,
  }).format(balance);
}

export function AccountsOverview({ accounts }: AccountsOverviewProps) {
  if (accounts.length === 0) {
    return null;
  }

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
    <div className="grid gap-4 md:grid-cols-2">
      {Object.entries(grouped).map(([institutionName, accts]) => (
        <Card key={institutionName}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">{institutionName}</CardTitle>
              {accts[0].institutionStatus === "requires_reauth" && (
                <Badge variant="destructive">Needs re-auth</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {accts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-medium">{account.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {account.type}
                    </div>
                  </div>
                  <div className="text-sm font-mono">
                    {formatBalance(
                      account.currentBalance,
                      account.currencyCode
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
