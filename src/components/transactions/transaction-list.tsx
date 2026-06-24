"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  currencyCode: string;
  merchantName: string | null;
  name: string;
  plaidCategory: string | null;
  customCategory: string | null;
  isRecurring: boolean;
  pending: boolean;
  accountName: string;
  accountType: string;
}

interface TransactionListProps {
  transactions: Transaction[];
  onCategoryChange?: (id: string, category: string | null) => void;
  compact?: boolean;
}

function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency,
  }).format(amount);
}

function formatCategory(category: string | null): string {
  if (!category) return "Uncategorized";
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function TransactionList({
  transactions,
  onCategoryChange,
  compact,
}: TransactionListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No transactions yet. Connect a bank account to get started.
      </div>
    );
  }

  const handleCategoryClick = (tx: Transaction) => {
    if (!onCategoryChange) return;
    setEditingId(tx.id);
    setEditValue(tx.customCategory || tx.plaidCategory || "");
  };

  const handleCategorySave = (id: string) => {
    if (!onCategoryChange) return;
    onCategoryChange(id, editValue || null);
    setEditingId(null);
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          {!compact && <TableHead>Category</TableHead>}
          {!compact && <TableHead>Account</TableHead>}
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((tx) => (
          <TableRow key={tx.id} className={tx.pending ? "opacity-60" : ""}>
            <TableCell className="whitespace-nowrap">
              {new Date(tx.date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <span>{tx.merchantName || tx.name}</span>
                {tx.pending && (
                  <Badge variant="outline" className="text-xs">
                    Pending
                  </Badge>
                )}
                {tx.isRecurring && (
                  <Badge variant="secondary" className="text-xs">
                    Recurring
                  </Badge>
                )}
              </div>
            </TableCell>
            {!compact && (
              <TableCell>
                {editingId === tx.id ? (
                  <Input
                    className="h-7 w-32 text-xs"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => handleCategorySave(tx.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCategorySave(tx.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    autoFocus
                  />
                ) : (
                  <span
                    className={`text-muted-foreground ${onCategoryChange ? "cursor-pointer hover:text-foreground transition-colors" : ""}`}
                    onClick={() => handleCategoryClick(tx)}
                  >
                    {formatCategory(tx.customCategory || tx.plaidCategory)}
                  </span>
                )}
              </TableCell>
            )}
            {!compact && (
              <TableCell className="text-muted-foreground">
                {tx.accountName}
              </TableCell>
            )}
            <TableCell
              className={`text-right font-mono ${
                tx.amount > 0 ? "text-destructive" : "text-green-600"
              }`}
            >
              {tx.amount > 0 ? "-" : "+"}
              {formatAmount(Math.abs(tx.amount), tx.currencyCode)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
