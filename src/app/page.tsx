"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaidLinkButton } from "@/components/plaid/plaid-link-button";
import { AccountsOverview } from "@/components/dashboard/accounts-overview";
import { TransactionList, type Transaction } from "@/components/transactions/transaction-list";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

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

interface SpendingByCategory {
  category: string;
  amount: number;
}

interface BudgetData {
  totalSpending: number;
  totalIncome: number;
  spendingBudget: number | null;
  remaining: number | null;
  percentUsed: number | null;
}

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function Dashboard() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [spending, setSpending] = useState<SpendingByCategory[]>([]);
  const [budget, setBudget] = useState<BudgetData | null>(null);
  const [syncing, setSyncing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const month = getCurrentMonth();
      const [accountsRes, transactionsRes, budgetRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/transactions?limit=10"),
        fetch(`/api/budget/${month}`),
      ]);

      const accountsData = await accountsRes.json();
      const transactionsData = await transactionsRes.json();
      const budgetData = await budgetRes.json();

      setAccounts(Array.isArray(accountsData) ? accountsData : []);
      setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      setBudget(budgetData);

      if (budgetData.categories) {
        setSpending(budgetData.categories);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/plaid/sync", { method: "POST" });
      await fetchData();
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      setSyncing(false);
    }
  };

  const totalBalance = accounts.reduce(
    (sum, a) => sum + (a.currentBalance || 0),
    0
  );

  const monthSpending = budget?.totalSpending || 0;
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-EU", {
      style: "currency",
      currency: "EUR",
    }).format(n);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="flex gap-2">
          {accounts.length > 0 && (
            <Button variant="outline" onClick={handleSync} disabled={syncing}>
              {syncing ? "Syncing..." : "Sync Transactions"}
            </Button>
          )}
          <PlaidLinkButton onSuccess={fetchData} />
        </div>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-lg font-medium mb-2">Welcome to Foro</h2>
            <p className="text-muted-foreground mb-4">
              Connect your Chase or Banco Santander account to start tracking
              your spending.
            </p>
            <PlaidLinkButton onSuccess={fetchData} />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground font-normal">
                  Total Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold font-mono">
                  {fmt(totalBalance)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground font-normal">
                  Month Spending
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold font-mono text-destructive">
                  {fmt(monthSpending)}
                </div>
              </CardContent>
            </Card>
            {budget?.spendingBudget ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground font-normal">
                    Budget Remaining
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-semibold font-mono ${
                      (budget.remaining || 0) >= 0
                        ? "text-green-600"
                        : "text-destructive"
                    }`}
                  >
                    {fmt(budget.remaining || 0)}
                  </div>
                  <Progress
                    value={Math.min(budget.percentUsed || 0, 100)}
                    className="h-1.5 mt-2"
                  />
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground font-normal">
                    Accounts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold">
                    {accounts.length}
                  </div>
                  <Link
                    href="/budget"
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Set up a budget &rarr;
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          <AccountsOverview accounts={accounts} />

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Spending by Category
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SpendingChart data={spending} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Recent Transactions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TransactionList transactions={transactions} compact />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
