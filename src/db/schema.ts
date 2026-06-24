import { sqliteTable, text, real, integer } from "drizzle-orm/sqlite-core";

export const institutions = sqliteTable("institutions", {
  id: text("id").primaryKey(),
  plaidItemId: text("plaid_item_id").unique(),
  name: text("name").notNull(),
  plaidAccessToken: text("plaid_access_token").notNull(),
  transactionsCursor: text("transactions_cursor"),
  status: text("status", {
    enum: ["healthy", "requires_reauth", "error"],
  })
    .notNull()
    .default("healthy"),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  institutionId: text("institution_id")
    .notNull()
    .references(() => institutions.id, { onDelete: "cascade" }),
  plaidAccountId: text("plaid_account_id").unique(),
  name: text("name").notNull(),
  officialName: text("official_name"),
  type: text("type", {
    enum: ["checking", "savings", "credit"],
  }).notNull(),
  subtype: text("subtype"),
  currentBalance: real("current_balance"),
  availableBalance: real("available_balance"),
  currencyCode: text("currency_code").notNull().default("EUR"),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  plaidTransactionId: text("plaid_transaction_id").unique(),
  date: text("date").notNull(),
  amount: real("amount").notNull(),
  currencyCode: text("currency_code").notNull().default("EUR"),
  merchantName: text("merchant_name"),
  name: text("name").notNull(),
  plaidCategory: text("plaid_category"),
  plaidCategoryId: text("plaid_category_id"),
  customCategory: text("custom_category"),
  isRecurring: integer("is_recurring", { mode: "boolean" })
    .notNull()
    .default(false),
  pending: integer("pending", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const budgetConfig = sqliteTable("budget_config", {
  id: text("id").primaryKey(),
  month: text("month").notNull().unique(),
  monthlyIncome: real("monthly_income").notNull(),
  savingsGoal: real("savings_goal").notNull(),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const exchangeRates = sqliteTable("exchange_rates", {
  id: text("id").primaryKey(),
  fromCurrency: text("from_currency").notNull(),
  toCurrency: text("to_currency").notNull(),
  rate: real("rate").notNull(),
  date: text("date").notNull(),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});
