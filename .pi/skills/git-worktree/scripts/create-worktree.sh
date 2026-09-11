#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../.." && git rev-parse --show-toplevel)"
BRANCH_NAME="${1:-}"

if [ -z "$BRANCH_NAME" ]; then
  echo "Usage: create-worktree.sh <branch-name> [base-branch]"
  echo ""
  echo "Examples:"
  echo "  create-worktree.sh feature/new-ui           # Creates branch from current HEAD"
  echo "  create-worktree.sh feature/new-ui main       # Creates branch from 'main'"
  exit 1
fi

BASE_BRANCH="${2:-HEAD}"
WORKTREE_DIR="${REPO_ROOT}/../$(basename "$REPO_ROOT")-${BRANCH_NAME//\//-}"

# Check if branch already exists locally
if git -C "$REPO_ROOT" show-ref --verify --quiet "refs/heads/${BRANCH_NAME}"; then
  echo "Branch '${BRANCH_NAME}' already exists. Creating worktree from existing branch..."
  git -C "$REPO_ROOT" worktree add "$WORKTREE_DIR" "$BRANCH_NAME"
else
  echo "Creating new branch '${BRANCH_NAME}' from ${BASE_BRANCH}..."
  git -C "$REPO_ROOT" worktree add -b "$BRANCH_NAME" "$WORKTREE_DIR" "$BASE_BRANCH"
fi

echo ""
echo "Worktree created at: ${WORKTREE_DIR}"

cd "$WORKTREE_DIR"

# Install dependencies (Yarn zero-installs cache is shared, but node_modules are per-worktree)
if [ -f "yarn.lock" ] || [ -f ".yarnrc.yml" ]; then
  echo "Running yarn install..."
  yarn install
elif [ -f "package-lock.json" ]; then
  echo "Running npm install..."
  npm install
fi

echo ""
echo "=========================================="
echo "Worktree '${BRANCH_NAME}' ready!"
echo ""
echo "Directory: ${WORKTREE_DIR}"
echo "Branch:    ${BRANCH_NAME}"
echo ""
echo "To start developing:"
echo "  cd ${WORKTREE_DIR}"
echo ""
echo "To start the API (if needed):"
echo "  npm run api"
echo ""
echo "To start Metro on a non-default port (avoid conflicts):"
echo "  npx expo start --port 8082 --android"
echo ""
echo "To remove this worktree when done:"
echo "  ../../.pi/skills/git-worktree/scripts/remove-worktree.sh ${BRANCH_NAME}"
echo "=========================================="
