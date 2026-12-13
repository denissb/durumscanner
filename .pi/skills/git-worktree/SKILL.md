---
name: git-worktree
description: Manages git worktrees for parallel feature development with multiple AI agents. Creates, lists, and removes isolated worktrees so different agents can work on separate branches simultaneously without interfering with each other's Metro bundler, node_modules, or uncommitted changes. Use when the user wants to work on multiple features in parallel, spin up a new agent for a branch, or manage long-lived feature worktrees.
---

# Git Worktree Skill

Work on multiple features in parallel using git worktrees. Each worktree is an isolated working directory linked to a different branch, with its own Metro bundler port and `node_modules`.

## Why Worktrees?

- **Parallel AI agents**: Each agent gets its own directory + branch — no stepping on uncommitted changes.
- **No branch switching**: Stay on `main` while a feature cooks in `../durumscanner-feature-x`.
- **Isolated Metro bundlers**: Each worktree can run `expo start` on a different port without conflicts.
- **Shared git history**: All worktrees share the same `.git` object database; commits, fetches, and pushes are instant.

## Quick Start

### 1. Create a worktree for a new feature

```bash
./scripts/create-worktree.sh feature/new-ui
```

This creates `../durumscanner-feature-new-ui`, checks out a new branch `feature/new-ui`, and runs `yarn install`.

Create from a specific base branch:
```bash
./scripts/create-worktree.sh feature/new-ui main
```

### 2. List all worktrees

```bash
./scripts/list-worktrees.sh
```

### 3. Remove a worktree when done

```bash
./scripts/remove-worktree.sh feature/new-ui
```

This removes the worktree directory and optionally deletes the branch if it has no other worktrees.

## Developing in a Worktree

After creating, `cd` into the new directory:

```bash
cd ../durumscanner-feature-new-ui
```

### Start the backend API (if needed)
```bash
npm run api
```

### Start the Android app on a non-conflicting port
```bash
npx expo start --port 8082 --android
```

**Port allocation convention** (to avoid Metro conflicts across worktrees):

| Worktree | Metro Port | Notes |
|----------|-----------|-------|
| Main repo | 8081 (default) | — |
| First worktree | 8082 | e.g. `feature/new-ui` |
| Second worktree | 8083 | e.g. `feature/maps-redesign` |

If a port is already in use, Expo will prompt or auto-increment.

## How It Works

### Directory Layout
```
~/work/
├── DurumScanner/              # main repo (branch: main)
│   ├── .git/
│   ├── src/
│   ├── .pi/skills/git-worktree/
│   │   ├── SKILL.md
│   │   └── scripts/
│   │       ├── create-worktree.sh
│   │       ├── list-worktrees.sh
│   │       └── remove-worktree.sh
│   └── ...
├── DurumScanner-feature-new-ui/   # worktree (branch: feature/new-ui)
│   ├── src/
│   └── node_modules/          # isolated per worktree
└── DurumScanner-fix-crash/        # another worktree
    └── ...
```

### What Gets Shared
- `.git/` object database and refs (all worktrees see the same remotes, tags, and history)
- `.yarn/cache/` (committed zero-installs cache)
- `assets/`, `android/`, `ios/` (unless you change them — then commit from that worktree)

### What Is Isolated
- `node_modules/` (each worktree runs its own `yarn install`)
- Metro bundler cache (`.expo/` is recreated per worktree)
- Any uncommitted changes or stashes

## Tips & Gotchas

1. **Never run `git checkout` inside a worktree** to switch branches — worktrees are locked to one branch. Use `git worktree add` or the `create-worktree.sh` script instead.
2. **Clean builds from cached native dirs**: If you modify `android/` or `ios/` in one worktree, the prebuilt native directories may drift. Run `npm run clean` (expo prebuild --clean) in the affected worktree if you see native build errors.
3. **`.env` files are not shared**: Each worktree has its own `.env` copy. If you change API keys or `API_BASE_URL`, copy the file or symlink it:
   ```bash
   ln -s ~/work/DurumScanner/.env ../durumscanner-feature-x/.env
   ```
4. **Avoid long branch names in paths**: The script sanitizes `/` to `-`, but very long names still make tab-completion tedious.
5. **Stash before creating**: If the main repo has uncommitted changes, stash or commit them first — `git worktree` refuses to create a worktree when the target branch's checkout would overwrite tracked files.
6. **Worktree limit**: Git has no hard limit, but practical limit is ~5-10 active worktrees before context-switching overhead outweighs benefits.

## Reference: Raw Git Commands

If you prefer manual control over the scripts:

```bash
# Create worktree from existing branch
git worktree add ../durumscanner-feature-x feature/x

# Create worktree + new branch from HEAD
git worktree add -b feature/x ../durumscanner-feature-x

# List worktrees
git worktree list

# Remove worktree (fails if dirty; use --force to override)
git worktree remove ../durumscanner-feature-x

# Prune orphaned worktree metadata
git worktree prune
```
