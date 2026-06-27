# How Turborepo Works - Deep Dive 🧠

## The Problem We're Solving

Imagine you have 3 separate projects in one repo:
- Frontend (Next.js)
- Backend (Node.js)
- Code Executor (Node.js)

**Without Turborepo:**
```
pnpm build
├─ Build backend       (5 seconds)
├─ Build frontend      (8 seconds)  
├─ Build code-executor (3 seconds)
├─ Commit code changes
├─ Build again 
├─ Build backend       (5 seconds) ← WASTED! Nothing changed!
├─ Build frontend      (8 seconds) ← WASTED! Nothing changed!
└─ Build code-executor (3 seconds) ← WASTED! Nothing changed!
   Total wasted: 16 seconds per redundant build
```

**With Turborepo:**
```
pnpm build
├─ Backend: DONE (5s)
├─ Frontend: DONE (8s)  
├─ Code Executor: DONE (3s)
├─ Commit code changes
├─ pnpm build          ← Checks if anything actually changed
├─ Backend: CACHED (instant) ← Nothing changed, use cache!
├─ Frontend: CACHED (instant) ← Nothing changed, use cache!
└─ Code Executor: CACHED (instant) ← Nothing changed, use cache!
   Total saved: 16 seconds (entire build is instant!)
```

## How Turborepo's Caching Works

### Step 1: Compute Hash for Each Task

When you run `pnpm build`, Turborepo creates a **unique hash** for each package's build task:

```
Backend Build Hash = SHA256(
  source_files +
  package.json +
  tsconfig.json +
  node_modules versions +
  NODE_ENV variable +
  ...other inputs...
)
= "e8fa2fbae0e7750a"
```

This hash represents: "If all these inputs are the same, the output will be the same"

### Step 2: Check the Cache

Turborepo looks for `.turbo/`directory:

```
.turbo/
├── cache/
│   └── e8fa2fbae0e7750a
│       ├── dist/
│       │   ├── index.js
│       │   ├── types.d.ts
│       │   └── package.json
│       └── turbo-build.log
```

**If hash matches and cache exists:**
```
✅ Task hit! Using cached output instead of rebuilding
```

**If hash doesn't match or cache missing:**
```
❌ Cache miss. Running: tsc
...build output...
💾 Saving to cache with hash: e8fa2fbae0e7750a
```

### Step 3: Restore Outputs

Turborepo copies cached outputs back:

```
.turbo/cache/e8fa2fbae0e7750a/dist/ 
    ↓ (copy to)
apps/backend/dist/
```

**Result:** Your app thinks the build happened, but it was instant! ⚡

## Real Scenario: You Modify Backend

```
Initial state (everything built and cached):
├─ backend/src/index.js [CACHED: e8fa2f...]
├─ frontend/... [CACHED: 029e6b...]
└─ code-executor/... [CACHED: 811e1b...]

You modify backend/src/api.js and run: pnpm build

Hashing phase:
├─ Backend: NEW HASH = "a1b2c3..." (source changed!)
├─ Frontend: HASH = "029e6b..." (same - didn't change)
└─ Code Executor: HASH = "811e1b..." (same - didn't change)

Build phase:
├─ Backend: Cache MISS (hash mismatch) → rebuild (5 seconds) 🏗️
├─ Frontend: Cache HIT → instant ⚡
└─ Code Executor: Cache HIT → instant ⚡

Total time: ~5 seconds (instead of 16 seconds)
```

## Task Dependencies (The Power of Turborepo)

Edit `turbo.json` to say: "Test only after building"

```json
{
  "tasks": {
    "build": {
      "cache": true
    },
    "test": {
      "dependsOn": ["build"],    // 👈 Wait for build first!
      "cache": true
    }
  }
}
```

**When you run:** `pnpm test`

Turborepo creates execution graph:
```
Backend                Frontend              Code-Executor
   ↓                      ↓                        ↓
[build] → [build] → [build]  (all parallel)
   ↓                      ↓                        ↓
[test] ← [test] ← [test]  (only after builds done)
```

**Parallel vs Sequential:**
```
Without dependsOn (parallel, wrong):
├─ Backend build
├─ Backend test (❌ build might not be done!)
├─ Frontend build
└─ Frontend test (❌ build might not be done!)

With dependsOn (correct):
├─ Backend build → Backend test
├─ Frontend build → Frontend test  (all in parallel!)
└─ Code-Executor build → Code-Executor test
```

## Cache Invalidation Rules

### Sources of Truth (turbo.json)

```json
{
  "tasks": {
    "build": {
      "outputs": ["dist/**"],
      "cache": true
    }
  },
  "globalDependencies": [
    "tsconfig.json",    // If changes, rebuild all!
    "eslintrc*"         // If changes, relint all!
  ],
  "globalEnv": [
    "CI",               // If changes, rebuild all!
    "NODE_ENV"          // If changes, rebuild all!
  ]
}
```

**What triggers cache invalidation:**

```
✅ Code change in package/src/*          → Rebuilds that package only
✅ package.json change                   → Rebuilds that package only
✅ tsconfig.json change (global)         → Rebuilds ALL packages
✅ NODE_ENV env var change (global)      → Rebuilds ALL packages
✅ .turbo/ folder deleted                → Rebuilds ALL packages
✅ pnpm turbo cache clean                → Clears cache
✅ pnpm turbo run build --force          → Skips cache, rebuilds all
```

## How Backend and Frontend Share Code

Say you want frontend to use types from backend:

### Directory Structure
```
apps/
├── backend/
│   ├── package.json (name: @interview-platform/backend)
│   ├── src/
│   │   └── types.ts (export interface User { ... })
│   └── tsconfig.json
└── frontend/
    ├── package.json (depends on @interview-platform/backend)
    ├── src/
    │   └── app.tsx (import { User } from '@interview-platform/backend')
    └── tsconfig.json
```

### Step-by-step

**Step 1:** Frontend declares dependency:
```json
// apps/frontend/package.json
{
  "dependencies": {
    "@interview-platform/backend": "*"  // Means: "from this monorepo"
  }
}
```

**Step 2:** `pnpm install` links them:
```bash
# pnpm creates a symlink:
apps/frontend/node_modules/@interview-platform/backend → ../../backend/
```

**Step 3:** Frontend imports:
```typescript
import type { User } from '@interview-platform/backend';
// Actually imports from: apps/backend/src/types.ts
```

**Step 4:** Turborepo knows dependency:
```
When building frontend:
1. Check: does frontend depend on backends code?
2. If backend hasn't changed: use cached backend
3. If backend changed: rebuild backend first, then frontend
```

## Visualizing a Build Run

```
Your command:
$ pnpm build

Turborepo's brain:
1️⃣  Discovery Phase
   ├─ Found 3 packages: backend, frontend, code-executor
   └─ Found script "build" in all 3
   
2️⃣  Hashing Phase
   ├─ Backend: hash = a1b2c3d4
   │  ├─ Source files
   │  ├─ Dependencies
   │  ├─ Config files
   │  └─ Env vars
   ├─ Frontend: hash = x9y8z7w6
   │  └─ (same inputs analyzed)
   └─ Code-Executor: hash = m5n4o3p2
      └─ (same inputs analyzed)

3️⃣  Cache Check Phase
   ├─ Backend a1b2c3d4: NOT IN CACHE ❌
   ├─ Frontend x9y8z7w6: NOT IN CACHE ❌
   └─ Code-Executor m5n4o3p2: NOT IN CACHE ❌

4️⃣  Execution Phase (runs in parallel!)
   ├─ Backend: Running $ tsc
   │  └─ Output saved to .turbo/cache/a1b2c3d4/
   ├─ Frontend: Running $ next build
   │  └─ Output saved to .turbo/cache/x9y8z7w6/
   └─ Code-Executor: Running $ tsc
      └─ Output saved to .turbo/cache/m5n4o3p2/

5️⃣  Output Restoration
   ├─ Backend dist/ restored from cache
   ├─ Frontend .next/ restored from cache
   └─ Code-Executor dist/ restored from cache

Done! Total: 16.2s

---

Next build (nothing changed):
$ pnpm build

Same phases 1-3, but cache check shows:
   ├─ Backend a1b2c3d4: ✅ IN CACHE
   ├─ Frontend x9y8z7w6: ✅ IN CACHE
   └─ Code-Executor m5n4o3p2: ✅ IN CACHE

Skip execution, restore all outputs instantly:
Done! Total: 0.2s ⚡⚡⚡
```

## Key Takeaway

**Turborepo = Smart Build Orchestrator**

| Aspect | What it does |
|--------|------------|
| **Discovery** | Finds all packages and scripts |
| **Hashing** | Creates fingerprints of inputs |
| **Caching** | Stores outputs by fingerprint |
| **Parallelization** | Runs independent builds simultaneously |
| **Dependency Handling** | Runs dependent tasks in correct order |
| **Workspace Linking** | Lets packages depend on each other |

**Result:** Fast, predictable monorepo builds that scale with team size!

## Next: Make It Even Faster

### Remote Caching
Upload cache to S3/Vercel so CI can reuse:
```bash
# CI machine 1 builds → uploads cache
# CI machine 2 builds → downloads cache → instant!
```

### Filtering
Build only what changed:
```bash
# Only build packages that changed since main
pnpm build --filter='[origin/main]'
```

### Watch Mode
Rebuild only on changes:
```bash
pnpm turbo watch run build
```

This is enterprise-grade monorepo management! 🚀
