"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TransactionList,
  type Transaction,
} from "@/components/transactions/transaction-list";

interface Account {
  id: string;
  name: string;
  institutionName: string;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [accountId, setAccountId] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/accounts")
      .then((res) => res.json())
      .then((data) => setAccounts(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  const fetchTransactions = useCallback(async () => {
    const params = new URLSearchParams({ limit: "200" });
    if (search) params.set("search", search);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (accountId && accountId !== "all") params.set("accountId", accountId);

    try {
      const res = await fetch(`/api/transactions?${params}`);
      const data = await res.json();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setLoading(false);
    }
  }, [search, startDate, endDate, accountId]);

  useEffect(() => {
    setLoading(true);
    const timeoutId = setTimeout(fetchTransactions, 300);
    return () => clearTimeout(timeoutId);
  }, [fetchTransactions]);

  const handleCategoryChange = async (
    id: string,
    category: string | null
  ) => {
    try {
      await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customCategory: category }),
      });
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.id === id ? { ...tx, customCategory: category } : tx
        )
      );
    } catch (error) {
      console.error("Error updating category:", error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Transactions</h1>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="w-64">
          <Label className="text-xs text-muted-foreground mb-1">Search</Label>
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1">From</Label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1">To</Label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        {accounts.length > 1 && (
          <div className="w-48">
            <Label className="text-xs text-muted-foreground mb-1">
              Account
            </Label>
            <Select value={accountId} onValueChange={(v) => setAccountId(v || "all")}>
              <SelectTrigger>
                <SelectValue placeholder="All accounts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All accounts</SelectItem>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.institutionName} — {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Transactions
            {transactions.length > 0 && (
              <span className="text-muted-foreground font-normal ml-2">
                ({transactions.length})
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading...
            </div>
          ) : (
            <TransactionList
              transactions={transactions}
              onCategoryChange={handleCategoryChange}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
