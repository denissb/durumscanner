#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../.." && git rev-parse --show-toplevel)"

echo "Git worktrees for $(basename "$REPO_ROOT")"
echo "=========================================="
git -C "$REPO_ROOT" worktree list --porcelain | awk '
  /^worktree/ { path=$2 }
  /^HEAD/ { head=$2 }
  /^branch/ { branch=$2; gsub(/^refs\/heads\//, "", branch) }
  /^detached/ { branch="(detached)" }
  /^$/ {
    if (path && branch) {
      printf "%-40s  %-30s  %s\n", path, branch, substr(head,1,8)
      path=""; branch=""; head=""
    }
  }
  END {
    if (path && branch) {
      printf "%-40s  %-30s  %s\n", path, branch, substr(head,1,8)
    }
  }
'
echo ""
echo "Branches with multiple worktrees (check for accidental duplication):"
git -C "$REPO_ROOT" worktree list | awk 'NR>1 {print $3}' | sort | uniq -d | while read -r dup; do
  echo "  ⚠️  ${dup}"
done
