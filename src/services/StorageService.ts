/*
## What StorageService Needs to Do

This is the only service that touches the filesystem. Everything else in the app goes through it — nothing reads or writes `budget.json` directly. Its responsibilities are:

1. **`loadData`** — read and parse `budget.json`. If the file doesn't exist yet, return sensible default data rather than crashing.
2. **`saveData`** — serialize `AppData` to formatted JSON and write it to `budget.json`. Must ensure the `data/` directory exists first.
3. **`getDefaultData`** — returns the initial `AppData` shape. Exported separately so other services can use it in tests without going through the filesystem.

---

## The Mocking Strategy

We **never** touch the real filesystem in tests. Vitest's `vi.mock('node:fs/promises')` replaces the entire `fs` module with a mock, then each test controls what `readFile` and `writeFile` return using `vi.mocked()`.

This is the pattern:

```ts
vi.mock('node:fs/promises')          // replace fs entirely
vi.mocked(fs.readFile).mockResolvedValue(...)   // control per test
```

The agent sees this and knows: `StorageService` must import from `node:fs/promises`, not `fs` — otherwise the mock won't intercept it.

------

## What the Agent Learns From This File

From the imports:
```ts
import * as fs from 'node:fs/promises'
import { StorageService, getDefaultData } from '../../src/services/StorageService'
```

- Create `src/services/StorageService.ts`
- Export a **class** `StorageService` with `loadData()` and `saveData(data)` methods
- Export a **standalone function** `getDefaultData()` — not a method, so other services can import it without instantiating the class
- Must import `fs` from `node:fs/promises` specifically — not `fs`, not `fs/promises`

From the tests the agent learns the precise behavior:
- `ENOENT` → silent fallback to default data
- `EACCES` or other errors → throw with `"Failed to load budget data"`
- Malformed JSON → throw with `"Failed to parse budget data"` — two **distinct** error messages, so the agent needs two separate catch paths
- `mkdir` with `{ recursive: true }` is called **before** `writeFile` — the call order test enforces this
- `getDefaultData` must return a **new object each call** — the shared reference test catches lazy implementations that return a constant




*/



import * as fs from 'node:fs/promises'
import type { AppData } from '../types/index'

const dataDirPath = 'data'
const dataFilePath = `${dataDirPath}/budget.json`

export function getDefaultData(): AppData {
  return {
    settings: {
      currency: 'KES',
      alertThreshold: 80,
    },
    budgets: [],
    transactions: [],
  }
}

export class StorageService {
  async loadData(): Promise<AppData> {
    let content: string
    try {
      content = await fs.readFile(dataFilePath, 'utf-8')
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error) {
        const code = (error as { code?: unknown }).code
        if (code === 'ENOENT') return getDefaultData()
      }
      throw new Error('Failed to load budget data')
    }

    try {
      return JSON.parse(content) as AppData
    } catch {
      throw new Error('Failed to parse budget data')
    }
  }

  async saveData(data: AppData): Promise<void> {
    try {
      await fs.mkdir(dataDirPath, { recursive: true })
      const content = JSON.stringify(data, null, 2)
      await fs.writeFile(dataFilePath, content, 'utf-8')
    } catch {
      throw new Error('Failed to save budget data')
    }
  }
}
