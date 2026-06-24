# Foro - Personal Finance Tracker

## Overview

A single-user web application for tracking monthly spending across Chase and Banco Santander accounts, measuring spending against a monthly budget derived from income and savings goals.

---

## Core Features

### 1. Bank Account Connection (Plaid)
- Connect Chase and Banco Santander accounts via Plaid Link
- Support multiple accounts per institution (checking, savings, credit cards)
- Automatic transaction sync via Plaid Transactions API
- Handle Plaid webhook notifications for new transactions and account updates
- Re-authentication flow when Plaid access tokens expire or require user action

### 2. Transaction Management
- View all transactions in a unified feed across both banks
- Automatic categorization via Plaid's built-in categories
- Manual category override (e.g., re-categorize a transaction)
- Search and filter by date range, category, account, amount
- Flag recurring transactions (subscriptions, rent, utilities)

### 3. Monthly Budget
- Set a monthly budget based on: `Budget = Income - Savings Goal`
- Define monthly income (manual input or derived from paycheck transactions)
- Define savings goals (fixed amount or percentage of income)
- Track spending against remaining budget in real-time
- Visual progress indicator showing budget consumption through the month

### 4. Spending Analytics
- Monthly spending breakdown by category (food, transport, entertainment, etc.)
- Month-over-month spending comparison
- Top spending categories and merchants
- Savings rate tracking (actual savings vs. goal)

### 5. Dashboard
- Current month budget status (spent / remaining / days left)
- Recent transactions list
- Spending by category chart
- Net worth snapshot (sum of all connected accounts)

---

## Technical Architecture

### Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | **Next.js 15 (App Router)** | Full-stack React framework, API routes for backend, server components for fast loads |
| Language | **TypeScript** | Type safety across frontend and backend |
| Database | **SQLite (via Drizzle ORM)** | Zero-config, file-based, perfect for single-user. Easy to back up (copy one file) |
| Styling | **Tailwind CSS + shadcn/ui** | Rapid UI development, good default components |
| Charts | **Recharts** | React-native charting, good for category breakdowns and trends |
| API Integration | **Plaid Node SDK** | Official SDK for Plaid API |
| Deployment | **Local / self-hosted** | No cloud dependency needed for single-user |

### Database Schema (Core Tables)

```
institutions
  id              TEXT PRIMARY KEY
  plaid_item_id   TEXT UNIQUE
  name            TEXT (e.g., "Chase", "Banco Santander")
  plaid_access_token TEXT
  status          TEXT (healthy | requires_reauth | error)
  created_at      TIMESTAMP
  updated_at      TIMESTAMP

accounts
  id              TEXT PRIMARY KEY
  institution_id  TEXT FK -> institutions
  plaid_account_id TEXT UNIQUE
  name            TEXT (e.g., "Checking", "Sapphire Reserve")
  type            TEXT (checking | savings | credit)
  subtype         TEXT
  current_balance DECIMAL
  currency_code   TEXT (USD | EUR)
  created_at      TIMESTAMP
  updated_at      TIMESTAMP

transactions
  id              TEXT PRIMARY KEY
  account_id      TEXT FK -> accounts
  plaid_transaction_id TEXT UNIQUE
  date            DATE
  amount          DECIMAL
  currency_code   TEXT
  merchant_name   TEXT
  plaid_category  TEXT (Plaid's category)
  custom_category TEXT (user override, nullable)
  is_recurring    BOOLEAN
  pending         BOOLEAN
  created_at      TIMESTAMP
  updated_at      TIMESTAMP

budget_config
  id              TEXT PRIMARY KEY
  month           TEXT (YYYY-MM)
  monthly_income  DECIMAL
  savings_goal    DECIMAL
  created_at      TIMESTAMP
  updated_at      TIMESTAMP

categories
  id              TEXT PRIMARY KEY
  name            TEXT
  color           TEXT (hex color for charts)
  icon            TEXT (optional icon identifier)
```

### API Routes

```
POST   /api/plaid/create-link-token    Create Plaid Link token for frontend
POST   /api/plaid/exchange-token       Exchange public token for access token after Link
POST   /api/plaid/webhook              Receive Plaid webhook notifications
POST   /api/plaid/sync                 Manual trigger to sync transactions

GET    /api/accounts                   List all connected accounts
DELETE /api/accounts/:id               Remove an account/institution

GET    /api/transactions               List transactions (with filters)
PATCH  /api/transactions/:id           Update category or recurring flag

GET    /api/budget/:month              Get budget config + spending summary for a month
PUT    /api/budget/:month              Set/update budget config

GET    /api/analytics/spending         Spending breakdown by category + period
GET    /api/analytics/trends           Month-over-month trends
```

### Plaid Integration Details

**Products needed:** `transactions`

**Plaid API flow:**
1. Frontend calls `/api/plaid/create-link-token` to get a `link_token`
2. Plaid Link opens in browser, user authenticates with bank
3. Plaid Link returns a `public_token` to frontend
4. Frontend sends `public_token` to `/api/plaid/exchange-token`
5. Backend exchanges for a permanent `access_token`, stores it encrypted
6. Backend calls Plaid Transactions Sync to pull historical transactions
7. Plaid sends webhooks for new/updated/removed transactions going forward

**Plaid environment:** Start with `sandbox` for development, move to `development` (100 live accounts free) for real bank connections.

**Multi-currency handling:** Chase transactions in USD, Santander (Spain) in EUR. Store `currency_code` per transaction and account. Primary display currency is EUR. USD transactions converted to EUR for budget calculations using daily exchange rates auto-fetched from the ECB (European Central Bank) free API. Rates cached in the database to avoid repeated fetches and to preserve historical conversion accuracy.

**Banco Santander Spain:** Plaid supports Santander ES. Spanish banks use PSD2/Open Banking under EU regulation, which Plaid accesses via its EU infrastructure. The Plaid Link flow is the same, but Santander ES may require periodic re-authentication (every 90 days per PSD2 rules). Handle `PENDING_EXPIRATION` webhooks to prompt re-auth.

### Security Considerations

- Plaid access tokens must be encrypted at rest (use AES-256 or similar)
- SQLite database file should have restricted file permissions (600)
- No authentication layer needed (single-user, local access)
- If exposed to network: add a simple password/PIN gate
- Environment variables for Plaid credentials (client_id, secret)
- `.env` file excluded from version control

---

## Project Structure

```
foro/
  src/
    app/
      page.tsx                  Dashboard
      accounts/page.tsx         Account management
      transactions/page.tsx     Transaction list
      budget/page.tsx           Budget configuration
      analytics/page.tsx        Spending analytics
      api/
        plaid/                  Plaid integration endpoints
        accounts/               Account CRUD
        transactions/           Transaction queries + updates
        budget/                 Budget config
        analytics/              Aggregation queries
    components/
      ui/                       shadcn/ui components
      charts/                   Recharts wrappers
      plaid/                    Plaid Link component
      transactions/             Transaction list, filters
      budget/                   Budget progress, config form
    db/
      schema.ts                 Drizzle schema definitions
      index.ts                  Database connection
      migrations/               SQL migrations
    lib/
      plaid.ts                  Plaid client setup
      encryption.ts             Token encryption utilities
      categories.ts             Category mapping helpers
  drizzle.config.ts
  .env.local                    Plaid keys, encryption key
  package.json
  tsconfig.json
  tailwind.config.ts
  next.config.ts
```

---

## Implementation Phases

### Phase 1: Foundation
- Next.js project setup with TypeScript, Tailwind, shadcn/ui
- SQLite database with Drizzle ORM schema + migrations
- Plaid client configuration
- Plaid Link integration (connect bank accounts)
- Basic transaction sync

### Phase 2: Core Experience
- Dashboard with account balances and recent transactions
- Transaction list with search/filter
- Manual category overrides
- Basic spending breakdown chart

### Phase 3: Budgeting
- Monthly budget configuration (income, savings goal)
- Budget progress tracking
- Budget vs. actual spending view

### Phase 4: Analytics & Polish
- Month-over-month trends
- Top merchants and categories
- Recurring transaction detection
- Net worth tracking

### Phase 5: Smart Budgeting
- **Estimated monthly income**: Automatically calculate average monthly income from past 3-6 months of transaction history (negative amounts = credits/income in Plaid). Pre-fill the budget config form with this estimate so the user doesn't have to enter income manually each month. Should handle variable income gracefully (median may be better than mean to ignore outliers like one-time refunds).

---

## Plaid Pricing Note

Plaid's **Development** environment allows 100 live Items (bank connections) for free - more than enough for personal use with 2 banks. No production plan needed unless this grows beyond personal use.

---

## Resolved Decisions

- **Banco Santander Spain** — Plaid EU infrastructure, PSD2 re-auth every 90 days
- **Display currency: EUR** — USD transactions converted for budget/analytics
- **Account types: checking, savings, credit only** — no investment accounts for now
- **Spending categories: Plaid defaults only** — no custom category definitions
- **Exchange rates: auto-fetched from ECB API** — cached daily in database
