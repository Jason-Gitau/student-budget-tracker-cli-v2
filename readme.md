



**TUI Library** → `ink` + `ink-testing-library`. It's React-for-CLIs, TypeScript-native, and critically — it has a proper testing library so your TUI components are actually testable. Perfect for TDD.

**Semester Budget** → Don't treat it as a separate mode. A budget period has a `startDate` and `endDate`. Monthly periods span one month, semester periods span ~16 weeks. Same model, same logic — the agent just labels it differently on the UI. Clean and simple.

**Categories** → Ship with a default set (`Food`, `Transport`, `Rent`, `Airtime/Data`, `Entertainment`, `Miscellaneous`). User can add custom ones in Budget Setup.

---

## Project Structure

This is the most important thing to align on, because every import path in every test file is a direct instruction to the agent about where code lives.

```
student-budget/
├── src/
│   ├── types/
│   │   └── index.ts          # All shared interfaces & enums
│   ├── models/
│   │   ├── BudgetPeriod.ts
│   │   ├── Transaction.ts
│   │   └── Category.ts
│   ├── services/
│   │   ├── StorageService.ts  # reads/writes the JSON file
│   │   ├── BudgetService.ts   # budget period CRUD + calculations
│   │   ├── TransactionService.ts
│   │   └── AlertService.ts    # threshold logic
│   ├── utils/
│   │   ├── dateUtils.ts
│   │   └── formatters.ts      # currency formatting, % display
│   └── ui/
│       ├── components/
│       │   ├── CategoryBar.tsx      # progress bar per category
│       │   ├── AlertBanner.tsx
│       │   └── TransactionList.tsx
│       └── screens/
│           ├── Dashboard.tsx
│           ├── ExpenseScreen.tsx
│           ├── IncomeScreen.tsx
│           ├── BudgetSetupScreen.tsx
│           └── SettingsScreen.tsx
├── tests/
│   ├── models/
│   ├── services/
│   ├── utils/
│   └── ui/
│       ├── components/
│       └── screens/
├── data/
│   └── budget.json            # the live data file
├── jest.config.ts
├── tsconfig.json
└── package.json
```

---

## Testing Strategy (Layer by Layer)

We'll write tests in this order — from the inside out — because each layer depends on the one below:

```
types → models → utils → services → ui components → screens
```

This means:

**Layer 1** — `types/index.ts` — no tests, just interfaces. But every test imports from here so we define it first.

**Layer 2** — `models/` — pure data shape validation tests. Does a `BudgetPeriod` correctly reject invalid data? Does a `Transaction` enforce required fields?

**Layer 3** — `utils/` — pure functions, easiest to test. Date range checks, currency formatting, percentage calculation.

**Layer 4** — `services/` — the core business logic. `AlertService` is the most critical — test the threshold logic thoroughly. `StorageService` we mock the filesystem. `BudgetService` and `TransactionService` test calculations against known data.

**Layer 5** — `ui/components/` — use `ink-testing-library` to test rendered output. Does `CategoryBar` show yellow when at 80%? Does `AlertBanner` render the right message?

**Layer 6** — `ui/screens/` — integration-level TUI tests. Does the Dashboard show all active alerts?

---

## How the Agent Reads the Tests

Every test file's import is a contract. For example:

```ts
// tests/services/AlertService.test.ts
import { AlertService } from '../../src/services/AlertService';
import { BudgetPeriod } from '../../src/types/index';
```

The agent sees this and knows: create `src/services/AlertService.ts` and the `BudgetPeriod` type must live in `src/types/index.ts`. You don't have to tell it anything else about file placement.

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

