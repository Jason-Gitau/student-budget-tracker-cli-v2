# Student Budget CLI

`Student Budget CLI` is a TypeScript command-line app for tracking a student budget by period. It loads budget data from `data/budget.json`, computes income and expenses for the active period, highlights categories that are close to or over budget, and renders a text dashboard in the terminal.

The current implementation includes:
- Period-based budgeting for `monthly` and `semester` periods
- Income and expense tracking
- Per-category spending summaries
- Warning and critical budget alerts
- Interactive CLI commands for adding periods and transactions
- File-backed storage using JSON

## What The App Does

The app models budgeting around a `BudgetPeriod`.

- A period has a date range, total allocation, and category allocations.
- Transactions are matched into the period by date.
- Income increases the period total.
- Expenses are grouped by category and deducted from the allocated amount.
- Alerts fire when a category reaches the configured threshold or exceeds 100% of its allocation.

When you run the CLI, it can:

1. initialize a data file
2. add a budget period
3. add income
4. add an expense against a period category
5. show the dashboard for the active or selected period
6. list transactions for the active or selected period

When you run `show`, it:

1. loads data from `data/budget.json`
2. finds the active budget period for today, or falls back to the most recent period
3. computes a summary for that period
4. prints a dashboard showing totals, category bars, and active alerts

## How To Use It

### Prerequisites

- Node.js
- npm

### Install Dependencies

```bash
npm install
```

### Run The CLI

```bash
npm run cli
```

`npm run dev` is also wired to the CLI entrypoint.

### Available Commands

Show the active or most recent budget summary:

```bash
npm run cli -- show
```

Show a specific period:

```bash
npm run cli -- show 2026-03
```

Initialize a blank data file:

```bash
npm run cli -- init
```

Create a budget period interactively:

```bash
npm run cli -- add-period
```

Add an income transaction interactively:

```bash
npm run cli -- add-income
```

Add an expense transaction interactively:

```bash
npm run cli -- add-expense
```

List transactions for the active or selected period:

```bash
npm run cli -- transactions
```

```bash
npm run cli -- transactions 2026-03
```

Show command help:

```bash
npm run cli -- help
```

### Interactive Input Notes

- `add-period`, `add-income`, and `add-expense` prompt in the terminal for the values they need.
- `add-expense` requires a budget period that covers the transaction date.
- `add-income` can still be recorded even if no period exists yet.
- The CLI is intended for normal interactive terminal use.

### Run Tests

```bash
npm test
```

### Build The Project

Browser build:

```bash
npm run build
```

CLI build:

```bash
npm run build:cli
```

## Data File

The live app data is stored in:

```text
data/budget.json
```

That file contains:

- `settings`
- `budgets`
- `transactions`

Example shape:

```json
{
  "settings": {
    "currency": "KES",
    "alertThreshold": 80
  },
  "budgets": [
    {
      "id": "2026-03",
      "periodType": "monthly",
      "startDate": "2026-03-01",
      "endDate": "2026-03-31",
      "totalAllocated": 15000,
      "categories": [
        { "name": "Food", "allocated": 5000 },
        { "name": "Transport", "allocated": 2000 }
      ]
    }
  ],
  "transactions": [
    {
      "id": "tx-1",
      "date": "2026-03-03",
      "type": "income",
      "amount": 20000,
      "category": null,
      "description": "HELB disbursement",
      "incomeSource": "HELB"
    },
    {
      "id": "tx-2",
      "date": "2026-03-05",
      "type": "expense",
      "amount": 4500,
      "category": "Food",
      "description": "Groceries",
      "incomeSource": null
    }
  ]
}
```

## Example Output

```text
Student Budget CLI
Viewing March 2026

March 2026 (monthly, threshold 80%)
Income: KES 20,000.00
Expenses: KES 10,400.00
Net Balance: KES 9,600.00
```

## Architecture

The codebase is organized in layers so the business rules stay separate from rendering and storage.

### `src/types`

Shared contracts for the whole app:

- period types
- transaction types
- alert levels
- stored data shapes
- computed summary shapes

`src/types/index.ts` is the main source of truth for cross-layer data contracts.

### `src/models`

Domain validation and small model helpers.

- `BudgetPeriod.ts` validates period structure and allocation rules
- `Transaction.ts` validates income and expense rules
- `Category.ts` contains category helpers and default categories

These files are intentionally small and focused on domain correctness.

### `src/utils`

Pure helper functions with no storage or UI concerns.

- `dateUtils.ts` handles period IDs, date ranges, date checks, and display formatting
- `formatters.ts` handles currency, percentage, period label, and remaining-budget formatting

### `src/services`

Application logic and persistence.

- `StorageService.ts`
  Reads and writes `data/budget.json`
- `BudgetService.ts`
  Creates periods, finds active periods, and computes category and period summaries
- `TransactionService.ts`
  Adds, deletes, filters, and aggregates transactions
- `AlertService.ts`
  Evaluates threshold-based alerts and produces user-facing alert messages

This is the core business layer of the app.

### `src/ui`

Terminal-oriented presentation components.

- `components/AlertBanner.ts`
- `components/CategoryBar.ts`
- `screens/Dashboard.ts`

These render text-based output for the dashboard. The current tests exercise this layer as a CLI/TUI-style interface.

### `src/cli.ts`

The runtime entrypoint for the app.

It coordinates:

1. loading persisted data
2. routing commands
3. prompting for user input when needed
4. selecting the relevant period
5. saving new budgets and transactions
6. computing summaries and printing terminal output

## Project Structure

```text
typescript_v2/
|-- data/
|   `-- budget.json
|-- src/
|   |-- cli.ts
|   |-- models/
|   |-- services/
|   |-- types/
|   |-- ui/
|   `-- utils/
|-- tests/
|   |-- models/
|   |-- services/
|   |-- ui/
|   `-- utils/
|-- package.json
|-- tsconfig.json
`-- tsconfig.cli.json
```

## Testing Approach

The project is heavily test-driven.

- model tests cover validation rules
- utility tests cover pure formatting and date logic
- service tests cover business logic and storage behavior
- UI tests verify rendered dashboard text

Current test coverage is centered around the dashboard and service layers rather than interactive command workflows.

## Current Scope

What is implemented now:

- JSON-backed budget data
- interactive `init`, `add-period`, `add-income`, `add-expense`, `show`, and `transactions` commands
- summary computation for a budget period
- alert evaluation
- CLI dashboard rendering

What is not yet implemented as a full end-user workflow:

- multi-screen navigation
- persistent editing flows inside the terminal UI
- edit and delete commands for budgets and transactions
- richer reporting beyond the dashboard and period transaction list

## Notes

- The repository still contains the original Vite browser scaffold files, but the app itself is a CLI-first project.
- The tested UI is terminal-oriented, not a browser dashboard.


---

## How We Built This App With AI 

---

**Building With TDD and an AI Coding Agent**

This project was built using a test-driven development workflow powered by an AI coding agent. The idea is simple: instead of writing code and then testing it, we write the tests first — and let the agent write the code to make those tests pass.

Here is how the process works, step by step.

**Step 1 — Define the shared contract**

Before writing a single test or a single line of business logic, we designed the `src/types/index.ts` file together. This file defines every interface and enum in the application — what a `Transaction` looks like, what a `BudgetPeriod` contains, what an `Alert` carries. Every part of the codebase imports from this file. It is the foundation that everything else is built on top of.

**Step 2 — Write the tests layer by layer**

Tests were written in a deliberate order, starting from the innermost layer and working outward:

- **Models** first — validating raw data shapes and domain rules
- **Utilities** next — pure functions for dates and formatting
- **Services** after — the core business logic that the app runs on
- **UI components** last — testing what actually renders on screen

Each layer only depends on the layers below it, so the agent always has a stable foundation to build on.

**Step 3 — The agent reads the tests and writes the code**

Once a test file is ready, it is handed to the AI coding agent. The agent does not need to be told where to create files or what to name things — it figures that out entirely from the import statements in the test files. For example, if a test imports from `../../src/services/AlertService`, the agent knows exactly where to create that file and what to export from it.

The agent then writes the implementation code and runs the tests. It keeps iterating on the code until every test in the file passes. Only then does it move to the next layer.

**Step 4 — Tests act as a permanent safety net**

Because every behaviour in the app is covered by a test, the agent can never silently break something that was already working. If a change in one service accidentally affects another, the tests catch it immediately. This makes the codebase safe to extend and refactor at any point.

**Why this approach works well with AI**

AI coding agents are extremely good at writing implementation code when they have a precise specification to follow. Tests are the most precise specification you can give. Rather than describing what you want in natural language — which can be vague — tests describe exactly what inputs produce what outputs, what errors get thrown under what conditions, and what edge cases must be handled. The agent has no room to guess.

---

