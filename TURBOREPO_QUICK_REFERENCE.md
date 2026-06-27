# Turborepo Quick Reference - Interview Platform

## 🎯 Quick Start

```bash
# Install dependencies
pnpm install

# Start developing all apps
pnpm dev

# Build everything
pnpm build

# Test everything
pnpm test

# Lint everything
pnpm lint
```

## 🔨 Common Developer Workflows

### Developing just the frontend
```bash
pnpm dev --filter=@interview-platform/frontend
```
*Runs **only** frontend dev server, much faster!*

### Building just the backend
```bash
pnpm build --filter=@interview-platform/backend
```
*Rebuilds only backend code*

### Running tests for code-executor
```bash
pnpm test --filter=@interview-platform/code-executor
```

### Watch what Turborepo would do (without running)
```bash
pnpm turbo run build --dry
```
*Shows task graph and which would run*

### See dependency graph
```bash
pnpm turbo graph
```
*Generates visual dependency graph (opens in browser)*

## 📊 Understanding Output

### First run (nothing cached):
```
▓▓▓▓▓▓▓ @interview-platform/backend#build     DONE (5.2s)
▓▓▓▓▓▓▓ @interview-platform/frontend#build    DONE (8.1s)
▓▓▓▓▓▓▓ @interview-platform/code-executor#build DONE (3.3s)
Total: 16.6s
```

### Second run (everything cached):
```
█████████ @interview-platform/backend#build    (CACHED) 
█████████ @interview-platform/frontend#build   (CACHED)
█████████ @interview-platform/code-executor#build (CACHED)
Total: 0.2s ⚡
```

### Smart run (only backend changed):
```
▓▓▓▓▓▓▓ @interview-platform/backend#build     DONE (5.2s) ← This rebuilds
█████████ @interview-platform/frontend#build   (CACHED)  ← These use cache
█████████ @interview-platform/code-executor#build (CACHED)
Total: 5.4s ⚡
```

## 🔗 Making Packages Depend on Each Other

**Example:** Frontend needs to import types from backend

### Step 1: Add to frontend's package.json
```json
{
  "dependencies": {
    "@interview-platform/backend": "*"
  }
}
```

### Step 2: pnpm symlinks them
```bash
pnpm install
# Creates: apps/frontend/node_modules/@interview-platform/backend → ../../backend
```

### Step 3: Import in frontend code
```typescript
import type { User, Session } from '@interview-platform/backend';
```

## 📦 Adding Dependencies

### Add to frontend
```bash
pnpm add axios --filter=@interview-platform/frontend
# Or from frontend directory:
cd apps/frontend && pnpm add axios
```

### Add dev dependency to backend
```bash
pnpm add -D jest --filter=@interview-platform/backend
```

### Add to root (for all packages)
```bash
pnpm add -D typescript  # All packages share root node_modules
```

## 🧠 Cache Invalidation (When Cache Breaks)

Cache is invalidated when:
- ✅ Source code changes in that package
- ✅ Dependencies change (package.json)
- ✅ Global files change (tsconfig.json, env vars)
- ✅ You explicitly run `pnpm clean`

Clear cache if it acts weird:
```bash
pnpm clean        # Deletes all .turbo and build outputs
pnpm turbo cache clean  # Just Turborepo cache
```

## 🐛 Debugging

### Check why something isn't using cache
```bash
pnpm turbo run build --verbose
```
*Shows detailed logs including hash calculations*

### See package dependency tree
```bash
pnpm ls
```

### What's in a package's node_modules?
```bash
ls -la apps/backend/node_modules/@interview-platform/
```
*Should show symlinks to other packages*

### Force rebuild (skip cache)
```bash
pnpm turbo run build --force
```

## ⚙️ The Config Files Explained

### Root `package.json`
- Houses Turborepo + shared dev tools
- Defines `pnpm dev`, `pnpm build` shortcuts
- Never published to npm (`"private": true`)

### `pnpm-workspace.yaml`
- Tells pnpm which folders contain packages
- Enables symlinking between interdependent packages
- Simple: just lists glob patterns

### `turbo.json`
- The orchestration center
- Defines which tasks are cacheable
- Specifies output directories
- Lists global dependencies & env vars

### App `package.json`
- Each app is its own npm package
- Has `@interview-platform/` namespace
- Defines dependencies specific to that app
- Scripts: `dev`, `build`, `test`, `lint`

## 🚀 Production Building

```bash
# Build all, then run production servers
pnpm build
pnpm start  # Custom start script in root or use pm2

# Or build specific for deployment:
pnpm build --filter=@interview-platform/frontend
# Now apps/frontend/.next/ is ready for Vercel
```

## 🤔 Common Questions

**Q: Why put Turborepo in root package.json?**
A: Single source of truth. All apps share the same Turborepo version.

**Q: Can I run different versions of Turbo per app?**
A: Not recommended - use root's Turborepo for all.

**Q: What if an app doesn't have a `dev` script?**
A: Turborepo skips it. `pnpm dev` only runs for apps with dev script.

**Q: How do I deploy one app?**
A: Build it with `--filter`, then deploy that app's build folder.

**Q: Can Turborepo speed up CI/CD?**
A: YES! Store cache in S3/Vercel, pull in CI so builds are faster.

## 📚 Full Documentation
- [Turborepo Docs](https://turbo.build/docs)
- [pnpm Workspace](https://pnpm.io/workspaces)
- [Monorepo Tools](https://monorepo.tools/)
