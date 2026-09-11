#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../.." && git rev-parse --show-toplevel)"
BRANCH_NAME="${1:-}"

if [ -z "$BRANCH_NAME" ]; then
  echo "Usage: remove-worktree.sh <branch-name>"
  echo ""
  echo "Removes a worktree and optionally deletes the branch."
  echo ""
  echo "Current worktrees:"
  git -C "$REPO_ROOT" worktree list
  exit 1
fi

WORKTREE_DIR="${REPO_ROOT}/../$(basename "$REPO_ROOT")-${BRANCH_NAME//\//-}"

if [ ! -d "$WORKTREE_DIR" ]; then
  echo "Error: Worktree directory not found: ${WORKTREE_DIR}"
  echo ""
  echo "Current worktrees:"
  git -C "$REPO_ROOT" worktree list
  exit 1
fi

echo "Removing worktree: ${WORKTREE_DIR}"
git -C "$REPO_ROOT" worktree remove "$WORKTREE_DIR" 2>/dev/null || {
  echo "Worktree has uncommitted changes. Force remove? (y/N)"
  read -r response
  if [[ "$response" =~ ^[Yy]$ ]]; then
    git -C "$REPO_ROOT" worktree remove --force "$WORKTREE_DIR"
  else
    echo "Aborted."
    exit 1
  fi
}

echo ""
echo "Worktree removed."

# Check if branch still exists and has no other worktrees
if git -C "$REPO_ROOT" show-ref --verify --quiet "refs/heads/${BRANCH_NAME}"; then
  OTHER_WORKTREES=$(git -C "$REPO_ROOT" worktree list --porcelain | grep -c "^branch refs/heads/${BRANCH_NAME}$" || true)
  if [ "$OTHER_WORKTREES" -eq 0 ]; then
    echo ""
    echo "Branch '${BRANCH_NAME}' has no remaining worktrees."
    echo "Delete branch '${BRANCH_NAME}'? (y/N)"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
      git -C "$REPO_ROOT" branch -d "$BRANCH_NAME" 2>/dev/null || {
        echo "Branch has unmerged commits. Force delete? (y/N)"
        read -r response
        if [[ "$response" =~ ^[Yy]$ ]]; then
          git -C "$REPO_ROOT" branch -D "$BRANCH_NAME"
        fi
      }
    fi
  fi
fi

echo ""
echo "Done. Remaining worktrees:"
git -C "$REPO_ROOT" worktree list
