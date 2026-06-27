# Turborepo Monorepo Setup Guide

## 📋 Project Structure

```
interview-platform/
├── apps/
│   ├── backend/          # Node.js API server
│   ├── frontend/         # Next.js web application
│   └── code-executor/    # Code execution sandbox service
├── packages/             # (for future shared utilities)
├── package.json          # Root workspace config
├── pnpm-workspace.yaml   # pnpm monorepo definition
├── turbo.json           # Turborepo config (THE BRAIN)
├── pnpm-lock.yaml       # Locked dependency versions
└── .gitignore           # Git ignore rules
```

## 🚀 Common Commands

### Development
```bash
pnpm dev          # Runs dev mode for ALL apps that have a dev script
pnpm dev --filter=@interview-platform/frontend    # Run only frontend dev
pnpm dev --filter=@interview-platform/backend     # Run only backend dev
```

### Building
```bash
pnpm build        # Build ALL apps (Turborepo caches results!)
pnpm build --filter=@interview-platform/backend   # Build only backend
```

### Testing
```bash
pnpm test         # Run tests for ALL apps
pnpm test --filter=@interview-platform/frontend   # Test only frontend
```

### Linting
```bash
pnpm lint         # Lint all apps
```

### Cleanup
```bash
pnpm clean        # Remove all build artifacts and caches
```

## 🧠 How Turborepo Works

### Scenario 1: First Build
```
pnpm build
├─ Build backend     ✓ (5 seconds, outputs saved to cache)
├─ Build frontend    ✓ (8 seconds, outputs saved to cache)
└─ Build code-executor ✓ (3 seconds, outputs saved to cache)
TOTAL TIME: 16 seconds
```

### Scenario 2: No Changes, Build Again
```
pnpm build
├─ Build backend     ✓ CACHED (instant!)
├─ Build frontend    ✓ CACHED (instant!)
└─ Build code-executor ✓ CACHED (instant!)
TOTAL TIME: <1 second
```

### Scenario 3: Only Backend Changed
```
pnpm build
├─ Build backend        ✓ (5 seconds, needs rebuild)
├─ Build frontend       ✓ CACHED (instant, didn't change)
└─ Build code-executor  ✓ CACHED (instant, didn't change)
TOTAL TIME: ~5 seconds
```

## 📦 Adding Dependencies

### Add to a specific app
```bash
pnpm add express --filter=@interview-platform/backend
```

### Add dev dependency
```bash
pnpm add -D typescript --filter=@interview-platform/frontend
```

### Add to root (for shared dev tools)
```bash
pnpm add -D tsx      # Add tsx to root node_modules
```

## 🔗 Making Apps Depend on Each Other

If frontend needs types from backend:

1. In `apps/frontend/package.json`, add:
```json
{
  "dependencies": {
    "@interview-platform/backend": "*"
  }
}
```

2. pnpm automatically creates a symlink:
```
apps/frontend/node_modules/@interview-platform/backend 
  ↓ (symlink points to)
apps/backend/
```

3. Now frontend can import:
```javascript
import type { User } from '@interview-platform/backend';
```

## 🔄 Task Dependency Graph

Turborepo understands task dependencies. If you need a task to wait for another:

Edit `turbo.json`:
```json
{
  "tasks": {
    "build": {
      "outputs": ["dist/**"],
      "cache": true
    },
    "test": {
      "dependsOn": ["^build"],  // Run build first in dependencies
      "cache": true
    }
  }
}
```

The `^` means "in dependencies", so if frontend depends on backend:
```
pnpm test
├─ backend build ✓
├─ frontend build ✓
├─ backend test ✓
└─ frontend test ✓
```

## 💾 Caching Strategy

### Cached Tasks (✅ Can use cache)
- `build` - Output is predictable
- `lint` - Errors are deterministic
- `test` - Results are reproducible

### Non-Cached Tasks (❌ Don't cache)
- `dev` - Runs forever, interactive
- `format` - Has side effects (writes to disk)
- Database migrations - Not idempotent

## 📊 Seeing What Turborepo Does

```bash
# Show the task graph
pnpm turbo run build --graph

# Show detailed build output
pnpm turbo run build --verbose

# Dry run (show what would happen)
pnpm turbo run build --dry
```

## 🎯 Performance Tips

1. **Keep `.turbo/` in .gitignore** - It's cache directory, shouldn't be committed
2. **Use `^build` dependencies wisely** - Only if truly needed
3. **Enable remote caching** - Save builds to Vercel/S3 (advanced)
4. **Filter early** - Use `--filter` to build only what changed:
   ```bash
   pnpm build --filter='[origin/main]'  # Only changed since main
   ```

## 🆘 Troubleshooting

### "Module not found" errors
```bash
pnpm install  # Reinstall, pnpm might not have linked packages
```

### Cache seems wrong
```bash
pnpm clean  # Clear cache and rebuild
```

### Package not updating
```bash
pnpm update @interview-platform/backend  # Force update internal package
```

### Dependency issues
```bash
pnpm why package-name  # See why package is installed
pnpm ls                # Show entire dependency tree
```

## 📚 Next Steps

1. Setup TypeScript `tsconfig.json`s in each app
2. Add ESLint configurations
3. Setup CI/CD to use Turborepo (GitHub Actions example):
   ```yaml
   - run: pnpm build
     env:
       TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
   ```
4. Consider remote caching for faster CI builds
5. Add shared TypeScript packages in `packages/` directory

## 🔗 Useful Links
- [Turborepo Docs](https://turbo.build/docs)
- [pnpm Docs](https://pnpm.io/)
- [Monorepo Best Practices](https://monorepo.tools/)
